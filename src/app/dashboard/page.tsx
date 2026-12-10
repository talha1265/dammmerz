"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  LayoutDashboard,
  HardHat,
  Package,
  Users,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Store,
  FileText,
  ClipboardList,
  ShieldAlert,
  Bot,
  Smartphone,
  Sparkles,
  Search,
  Plus,
  CheckCircle2,
  X,
  AlertTriangle,
  Send,
  PhoneCall,
  Video,
  Trash2,
  Layers,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Printer,
  Download,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Eye,
  FileSpreadsheet,
  Mic,
  Volume2,
  Play,
  Square,
  Check,
  Activity,
  Clock,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  Wallet,
  Warehouse,
  Truck,
  ArrowLeftRight,
  Landmark,
  FileCheck,
  CheckSquare,
  ClipboardCheck,
  Scale,
  Lock,
  LogOut,
  UserPlus,
  KeyRound,
  EyeOff,
  MapPin,
  Phone,
  User,
  Pencil,
  Menu,
  HelpCircle,
} from "lucide-react";
import { initialMockState, sampleTemplateState, productTemplateState, MockState, UserAccount, UserRole, defaultOwnerAccount, BusinessProfile, BusinessAccountType, defaultBusinessProfile } from "@/lib/data/mock-db";
import { ResearchDossier } from "@/lib/agents/market-research";
import { CallSimulationResult } from "@/lib/agents/calling-agent";
import { MetaAdGenerationResult } from "@/lib/agents/meta-ads";
import type { AgenticCopilotPlan, AgenticActionItem } from "@/app/api/ai/agentic-copilot/route";
import { CustomSelect, ModernSelect } from "@/components/ui/select";
import { DashboardModals, DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { SalesOrdersView } from "@/components/dashboard/SalesOrdersView";

function DashboardContent() {
  const searchParams = useSearchParams();
  const paymentSuccess = searchParams.get("payment") === "success";
  const tierParam = searchParams.get("tier");
  const authErrorParam = searchParams.get("auth_error");
  const authEmailParam = searchParams.get("email");

  // CRM State with Multi-Business Workspace & LocalStorage Persistence
  const [workspaceId, setWorkspaceId] = useState<string>("default");
  const [data, setData] = useState<MockState>(initialMockState);
  const [isLoaded, setIsLoaded] = useState(false);

  // Authentication & Business Registration State
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [regForm, setRegForm] = useState({
    companyName: "",
    ownerName: "",
    email: "",
    password: "",
    phone: "",
    accountType: "service_based" as BusinessAccountType,
    businessSize: "small_local" as "small_local" | "mid_enterprise",
  });
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const initWorkspace = async () => {
      try {
        const urlWs = searchParams.get("workspace");
        const storedWs = localStorage.getItem("dammerz_workspace_id");
        const activeWs = (urlWs || storedWs || "default").trim() || "default";
        setWorkspaceId(activeWs);

        const saved = localStorage.getItem("dammerz_crm_state");
        const savedProfileRaw = localStorage.getItem("dammerz_business_profile");
        const savedProfile = savedProfileRaw ? (JSON.parse(savedProfileRaw) as BusinessProfile) : null;
        if (saved) {
          const parsed = JSON.parse(saved) as MockState;
          setData({
            ...initialMockState,
            ...parsed,
            users: parsed.users && parsed.users.length > 0 ? parsed.users : [defaultOwnerAccount],
            businessProfile: savedProfile || parsed.businessProfile || defaultBusinessProfile,
          });
        } else if (savedProfile) {
          setData((prev) => ({ ...prev, businessProfile: savedProfile }));
        }

        const savedUser = localStorage.getItem("dammerz_current_user");
        if (savedUser) {
          try {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser && parsedUser.username) {
              setCurrentUser(parsedUser);
            }
          } catch {
            localStorage.removeItem("dammerz_current_user");
          }
        }

        // Hydrate multi-device state from Neon PostgreSQL & verify HTTP-only session cookie
        const [dbRes, sessionRes] = await Promise.allSettled([
          fetch(`/api/crm/state?workspace=${encodeURIComponent(activeWs)}`, { cache: "no-store" }),
          fetch("/api/auth/session", { cache: "no-store", credentials: "include" }),
        ]);

        let resolvedWs = activeWs;
        if (!cancelled && sessionRes.status === "fulfilled" && sessionRes.value.ok) {
          const sessionJson = await sessionRes.value.json();
          if (sessionJson.authenticated && sessionJson.user) {
            setCurrentUser(sessionJson.user);
            if (sessionJson.workspaceId) {
              resolvedWs = sessionJson.workspaceId;
              setWorkspaceId(resolvedWs);
              try {
                localStorage.setItem("dammerz_workspace_id", resolvedWs);
              } catch { }
            }
            try {
              localStorage.setItem("dammerz_current_user", JSON.stringify(sessionJson.user));
            } catch { }
          }
        }

        let finalDbJson =
          dbRes.status === "fulfilled" && dbRes.value.ok ? await dbRes.value.json() : null;

        if (resolvedWs !== activeWs) {
          try {
            const wsRes = await fetch(`/api/crm/state?workspace=${encodeURIComponent(resolvedWs)}`, { cache: "no-store" });
            if (wsRes.ok) finalDbJson = await wsRes.json();
          } catch { }
        }

        if (!cancelled && finalDbJson?.syncedFromDb && finalDbJson.state) {
          const merged: MockState = {
            ...initialMockState,
            ...finalDbJson.state,
            users: finalDbJson.state.users?.length ? finalDbJson.state.users : [defaultOwnerAccount],
            businessProfile: finalDbJson.state.businessProfile || savedProfile || defaultBusinessProfile,
          };
          setData(merged);
          try {
            localStorage.setItem("dammerz_crm_state", JSON.stringify(merged));
            localStorage.setItem("dammerz_business_profile", JSON.stringify(merged.businessProfile));
          } catch { }
        }
      } catch (e) {
        console.error("Failed to load workspace state", e);
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    };
    initWorkspace();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateStateAndPersist = (updater: (prev: MockState) => MockState, overrideWorkspaceId?: string) => {
    const activeWs = overrideWorkspaceId || workspaceId || "default";
    setData((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem("dammerz_crm_state", JSON.stringify(next));
      } catch (e) {
        console.error("Failed to persist state", e);
      }
      // Multi-device PostgreSQL sync in background
      fetch("/api/crm/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: activeWs, state: next }),
      }).catch((err) => console.warn("Background DB sync skipped:", err));
      return next;
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const usersList = data.users && data.users.length > 0 ? data.users : [defaultOwnerAccount];
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
          workspaceId,
          fallbackUsers: usersList,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        setLoginError(result.error || "Invalid username/email or password.");
        return;
      }
      const nextWs = result.workspaceId || workspaceId || "default";
      setWorkspaceId(nextWs);
      try {
        localStorage.setItem("dammerz_workspace_id", nextWs);
      } catch { }

      // Hydrate that business workspace's state if switching accounts
      try {
        const wsRes = await fetch(`/api/crm/state?workspace=${encodeURIComponent(nextWs)}`, { cache: "no-store" });
        if (wsRes.ok) {
          const wsJson = await wsRes.json();
          if (wsJson.syncedFromDb && wsJson.state) {
            const merged = { ...initialMockState, ...wsJson.state };
            setData(merged);
            localStorage.setItem("dammerz_crm_state", JSON.stringify(merged));
            localStorage.setItem("dammerz_business_profile", JSON.stringify(merged.businessProfile));
          }
        }
      } catch { }

      setCurrentUser(result.user);
      try {
        localStorage.setItem("dammerz_current_user", JSON.stringify(result.user));
      } catch { }
      setLoginUsername("");
      setLoginPassword("");
      setActiveView("overview");
    } catch {
      setLoginError("Unable to reach authentication service.");
    }
  };

  const handleRegisterBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!regForm.companyName.trim() || !regForm.ownerName.trim() || !regForm.email.trim() || !regForm.password) {
      setLoginError("Please fill all required business registration fields.");
      return;
    }
    setRegLoading(true);
    try {
      const slug = regForm.companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 12) || "biz";
      const newWsId = `biz_${slug}_${Date.now().toString(36)}`;
      const cleanPhone = regForm.phone.trim();

      const ownerUser: UserAccount = {
        id: Date.now(),
        name: regForm.ownerName.trim(),
        username: regForm.email.trim().toLowerCase(),
        password: regForm.password,
        role: "owner",
        assignedSite: "Head Office & All Locations",
        phone: cleanPhone,
        status: "active",
        createdAt: new Date().toISOString().split("T")[0],
      };

      const newProfile: BusinessProfile = {
        ...defaultBusinessProfile,
        companyName: regForm.companyName.trim(),
        ownerName: regForm.ownerName.trim(),
        email: regForm.email.trim().toLowerCase(),
        phone: cleanPhone,
        accountType: regForm.accountType,
        businessSize: regForm.businessSize,
        onboardingCompleted: true,
      };

      const newState: MockState = {
        ...initialMockState,
        users: [ownerUser],
        businessProfile: newProfile,
      };

      const saveRes = await fetch("/api/crm/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: newWsId, state: newState }),
      });
      if (!saveRes.ok) {
        setLoginError("Could not register business workspace. Please try again.");
        return;
      }

      // Sign in as the new Owner
      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: ownerUser.username,
          password: regForm.password,
          workspaceId: newWsId,
          fallbackUsers: [ownerUser],
        }),
      });
      const loginJson = await loginRes.json();

      setWorkspaceId(newWsId);
      setData(newState);
      if (cleanPhone) setWhatsappOwnerPhone(cleanPhone);
      try {
        localStorage.setItem("dammerz_workspace_id", newWsId);
        localStorage.setItem("dammerz_crm_state", JSON.stringify(newState));
        localStorage.setItem("dammerz_business_profile", JSON.stringify(newProfile));
        localStorage.setItem("dammerz_current_user", JSON.stringify(loginJson.user || ownerUser));
      } catch { }

      // If Owner entered a WhatsApp number during registration, send WhatsApp confirmation immediately
      if (cleanPhone && cleanPhone.replace(/\D/g, "").length >= 10) {
        fetch("/api/whatsapp/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: cleanPhone,
            sendTest: true,
            workspaceId: newWsId,
            companyName: newProfile.companyName,
          }),
        }).catch(() => { });
      }

      setCurrentUser(loginJson.user || ownerUser);
      setActiveView("whatsapp");
    } catch {
      setLoginError("Registration failed. Please check your connection and try again.");
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = async () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("dammerz_current_user");
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch { }
    setActiveView("overview");
  };

  const handleClearAllData = () => {
    if (currentUser?.role !== "owner") {
      alert("Restricted: Only the Owner can clear company data.");
      return;
    }
    if (confirm("Are you sure you want to clear all data? This will reset all sites, sales, inventory, and logs to empty.")) {
      updateStateAndPersist((prev) => ({
        ...initialMockState,
        users: prev.users?.filter((u) => u.role === "owner").length
          ? prev.users.filter((u) => u.role === "owner")
          : [defaultOwnerAccount],
      }));
    }
  };

  const handleLoadSampleTemplate = () => {
    if (currentUser?.role !== "owner") {
      alert("Restricted: Only the Owner can load template data.");
      return;
    }
    const isProduct = data.businessProfile?.accountType === "product_based";
    const template = isProduct ? productTemplateState : sampleTemplateState;
    updateStateAndPersist((prev) => ({
      ...template,
      businessProfile: {
        ...template.businessProfile,
        companyName: prev.businessProfile?.companyName || template.businessProfile.companyName,
        gstin: prev.businessProfile?.gstin || template.businessProfile.gstin,
        accountType: prev.businessProfile?.accountType || template.businessProfile.accountType,
        onboardingCompleted: true,
      },
    }));
  };

  const [activeView, setActiveView] = useState<DashboardViewKey>("overview");

  // Selected site filter & warehouse location filter
  const [selectedSiteFilter, setSelectedSiteFilter] = useState<number | "all">("all");
  const [selectedWarehouseFilter, setSelectedWarehouseFilter] = useState<number | "all">("all");
  const [selectedShopFilter, setSelectedShopFilter] = useState<number | "all">("all");

  // Inventory & Sales Sub-Tab State
  const [inventoryTab, setInventoryTab] = useState<"stock" | "warehouses" | "transfers" | "grn" | "issues">("stock");
  const [salesTab, setSalesTab] = useState<"orders" | "invoices" | "pos">("orders");

  // Modals Open State
  const [modalOpen, setModalOpen] = useState<DashboardModalKey>("none");

  const [userForm, setUserForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "supervisor" as UserRole,
    assignedSite: "",
    phone: "",
  });

  // Form States for Shops & POS
  const [shopForm, setShopForm] = useState({
    name: "",
    code: "",
    location: "",
    city: "",
    managerName: "",
    phone: "",
    monthlyTurnover: "",
  });

  const [posForm, setPosForm] = useState({
    shopId: "",
    customerName: "",
    customerPhone: "",
    inventoryItemId: "",
    quantity: "",
    itemsSummary: "",
    paymentMode: "UPI" as "UPI" | "CASH" | "CARD" | "CREDIT",
    totalAmount: "",
  });

  const [orderForm, setOrderForm] = useState({
    shopId: "",
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    inventoryItemId: "",
    quantity: "",
    itemsSummary: "",
    totalAmount: "",
    paymentStatus: "cod" as "paid" | "unpaid" | "cod",
    channel: "WhatsApp" as "Walk-In" | "WhatsApp" | "Phone Call" | "Counter",
    deliveryDate: new Date().toISOString().split("T")[0],
    deductStock: true,
  });

  const [selectedShopBillForPrint, setSelectedShopBillForPrint] = useState<MockState["shopSales"][0] | null>(null);

  // Form States for Warehouse & Accounting
  const [transferForm, setTransferForm] = useState({
    fromLocation: "Central Warehouse & Yard - Manesar",
    toLocation: "CyberCity Site Store & Shed",
    itemName: "UltraTech Super Cement (53 Grade)",
    quantity: "",
    unit: "Bags",
    vehicleNo: "HR 55 AH 7890",
    challanNo: `DC-MAN-${Math.floor(1000 + Math.random() * 9000)}`,
  });

  const [grnForm, setGrnForm] = useState({
    poNumber: "PO-2026-089",
    vendorName: "Jindal Steel & Power Ltd",
    destination: "Central Warehouse & Yard - Manesar",
    itemName: "Fe550D TMT Steel Rebars",
    quantity: "",
    unit: "Tons",
    invoiceNo: "INV-JSPL-9921",
    qcStatus: "passed" as "passed" | "rejected" | "conditional",
  });

  const [issueForm, setIssueForm] = useState({
    location: "CyberCity Site Store & Shed",
    contractorOrGang: "Shree Ganesh Civil Subcontractors",
    workPackage: "4th Floor Structural Slab Pour",
    itemName: "UltraTech Super Cement (53 Grade)",
    quantity: "",
    unit: "Bags",
  });

  const [voucherForm, setVoucherForm] = useState({
    type: "journal" as "sales" | "purchase" | "payment" | "receipt" | "journal",
    debitAccount: "Raw Material Purchases - Steel (HSN 7214)",
    creditAccount: "Sundry Creditors (Jindal Steel & Power)",
    amount: "",
    narration: "Material supplies adjusted against running bill measurement",
    referenceDoc: "JV-REF-001",
  });

  // Invoice Bill & PO Bill Viewer State
  const [selectedInvoiceForBill, setSelectedInvoiceForBill] = useState<MockState["sales"][0] | null>(null);
  const [selectedPoForBill, setSelectedPoForBill] = useState<MockState["purchases"][0] | null>(null);
  const [selectedStaffForPayslip, setSelectedStaffForPayslip] = useState<MockState["staff"][0] | null>(null);

  // Site Staff AI Chatbot & Owner WhatsApp Setup State
  const [chatSiteId, setChatSiteId] = useState<string>("");
  const [whatsappSyncToPhone, setWhatsappSyncToPhone] = useState(true);
  const [isWhatsappAgentLoading, setIsWhatsappAgentLoading] = useState(false);
  const [whatsappOwnerPhone, setWhatsappOwnerPhone] = useState<string>("");
  const [whatsappSaving, setWhatsappSaving] = useState(false);
  const [whatsappSetupFeedback, setWhatsappSetupFeedback] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [whatsappGateway, setWhatsappGateway] = useState<{
    provider: "meta" | "sandbox";
    verifyToken: string;
  }>({
    provider: "sandbox",
    verifyToken: "dammerz_secure_webhook_verify_token",
  });
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);

  // Business Profile Draft & Owner Password Confirmation
  const [profileDraft, setProfileDraft] = useState<BusinessProfile>(defaultBusinessProfile);
  const [profileConfirmPassword, setProfileConfirmPassword] = useState("");
  const [profileConfirmError, setProfileConfirmError] = useState("");

  // Owner-Only Edit Approval & UX Toast Feedback
  const [editingApprovalId, setEditingApprovalId] = useState<number | null>(null);
  const [approvalEditForm, setApprovalEditForm] = useState({
    summary: "",
    siteName: "",
    item: "",
    quantity: "",
    totalAmount: "",
    partyName: "",
  });
  const [approvalEditError, setApprovalEditError] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCalendarStaffId, setSelectedCalendarStaffId] = useState<number | null>(null);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryLowOnly, setInventoryLowOnly] = useState(false);
  const [easyStockCustomDelta, setEasyStockCustomDelta] = useState<Record<number, string>>({});
  const [showAdvancedInventory, setShowAdvancedInventory] = useState(false);
  const [editingInventoryId, setEditingInventoryId] = useState<number | null>(null);
  const [inventoryEditForm, setInventoryEditForm] = useState({ unitCost: "", minThreshold: "" });
  const [easyQuickStockCmd, setEasyQuickStockCmd] = useState("");

  useEffect(() => {
    if (data.businessProfile?.accountType === "product_based") {
      setSalesTab("orders");
    } else if (data.businessProfile?.accountType === "service_based") {
      setSalesTab("invoices");
    }
  }, [data.businessProfile?.accountType]);

  useEffect(() => {
    if (activeView !== "whatsapp") return;
    let cancelled = false;
    fetch(`/api/whatsapp/setup?workspace=${encodeURIComponent(workspaceId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!cancelled && info) {
          setWhatsappGateway({
            provider: info.provider || "sandbox",
            verifyToken: info.verifyToken || "dammerz_secure_webhook_verify_token",
          });
          if (info.savedOwnerPhone && !whatsappOwnerPhone) {
            setWhatsappOwnerPhone(info.savedOwnerPhone);
          }
        }
      })
      .catch(() => { });

    // Keep dashboard synced with live CRM operations triggered from real WhatsApp phone
    const syncTimer = setInterval(() => {
      fetch(`/api/crm/state?workspace=${encodeURIComponent(workspaceId)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((dbJson) => {
          if (!cancelled && dbJson?.syncedFromDb && dbJson?.state) {
            setData((prev) => ({
              ...prev,
              ...dbJson.state,
              users: dbJson.state.users?.length ? dbJson.state.users : prev.users,
            }));
          }
        })
        .catch(() => { });
    }, 12000);

    return () => {
      cancelled = true;
      clearInterval(syncTimer);
    };
  }, [activeView]);

  const todayIsoDate = new Date().toISOString().split("T")[0];
  const currentYearMonth = todayIsoDate.slice(0, 7);
  const daysInCurrentMonth = new Date(
    Number(todayIsoDate.slice(0, 4)),
    Number(todayIsoDate.slice(5, 7)),
    0
  ).getDate();
  const currentDayOfMonth = Number(todayIsoDate.slice(8, 10));

  const getStaffDayStatus = (
    st: MockState["staff"][0],
    dayNum: number
  ): "present" | "half_day" | "absent" | "unmarked" | "future" => {
    const dateKey = `${currentYearMonth}-${String(dayNum).padStart(2, "0")}`;
    if (st.attendanceLog && st.attendanceLog[dateKey]) {
      return st.attendanceLog[dateKey];
    }
    if (dayNum === currentDayOfMonth) {
      return st.attendanceToday;
    }
    if (dayNum > currentDayOfMonth) {
      return "future";
    }
    return "unmarked";
  };

  const getStaffAttendanceSummary = (st: MockState["staff"][0]) => {
    let present = 0;
    let half = 0;
    let absent = 0;
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const status = getStaffDayStatus(st, d);
      if (status === "present") present += 1;
      else if (status === "half_day") half += 1;
      else if (status === "absent") absent += 1;
    }
    const effectiveDays = present + half * 0.5;
    const earnedSalary = st.dailyWage
      ? Math.round(effectiveDays * st.dailyWage)
      : Math.round(((st.monthlySalary || 0) / daysInCurrentMonth) * effectiveDays);
    return { present, half, absent, effectiveDays, earnedSalary };
  };

  const handleSetStaffAttendance = (
    staffId: number,
    dateKey: string,
    status: "present" | "half_day" | "absent"
  ) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) =>
        st.id === staffId
          ? {
            ...st,
            attendanceToday: dateKey === todayIsoDate ? status : st.attendanceToday,
            attendanceLog: {
              ...(st.attendanceLog || {}),
              [dateKey]: status,
            },
          }
          : st
      ),
    }));
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Global Motion Graphic Confirmation Overlay
  const [motionConfirm, setMotionConfirm] = useState<{
    type: "approved" | "declined" | "saved" | "ai";
    title: string;
    subtitle: string;
  } | null>(null);

  const triggerMotionConfirm = (
    type: "approved" | "declined" | "saved" | "ai",
    title: string,
    subtitle: string
  ) => {
    setMotionConfirm({ type, title, subtitle });
    setTimeout(() => {
      setMotionConfirm((curr) => (curr?.title === title ? null : curr));
    }, 1900);
  };

  // Autonomous Agentic AI Autopilot State
  const [agenticPlan, setAgenticPlan] = useState<AgenticCopilotPlan | null>(null);
  const [isAgenticLoading, setIsAgenticLoading] = useState(false);
  const [agenticGoal, setAgenticGoal] = useState("");

  const handleRunAgenticCopilot = async () => {
    setIsAgenticLoading(true);
    try {
      const accountType = data.businessProfile?.accountType === "product_based" ? "product_based" : "service_based";
      const lowStockItems = data.inventory
        .filter((i) => i.currentStock <= i.minThreshold)
        .map((i) => ({
          name: i.name,
          currentStock: i.currentStock,
          minThreshold: i.minThreshold,
          unit: i.unit,
          unitCost: i.unitCost,
        }));
      const unpaidInvoices = data.sales
        .filter((s) => s.paymentStatus !== "paid")
        .map((s) => ({
          invoiceNumber: s.invoiceNumber,
          clientName: s.clientName,
          totalAmount: s.totalAmount,
          dueDate: s.dueDate,
        }));
      const res = await fetch("/api/ai/agentic-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          goal: agenticGoal.trim() || undefined,
          snapshot: {
            companyName: data.businessProfile?.companyName,
            totalSalesInr,
            totalPurchasesInr,
            lowStockItems,
            unpaidInvoices,
            sites: data.sites.map((s) => ({
              name: s.name,
              budget: s.budget,
              spent: s.spent,
              progressPercent: s.progressPercent,
              activeLabor: s.activeLabor,
            })),
            shops: (data.shops || []).map((s) => ({
              name: s.name,
              monthlyTurnoverInr: s.monthlyTurnoverInr,
            })),
            pendingApprovalsCount,
          },
        }),
      });
      const result = await res.json();
      if (result.success && result.plan) {
        setAgenticPlan(result.plan);
        showToast("Agentic AI scan complete. Proactive plan ready.");
        triggerMotionConfirm("ai", "AGENTIC AI SCAN COMPLETE", `Health Score: ${result.plan.healthScore}/100 • ${result.plan.proactiveActions.length} Actions Ready`);
      }
    } catch (err) {
      console.error("Agentic copilot failed", err);
    } finally {
      setIsAgenticLoading(false);
    }
  };

  const handleStageAgenticAction = (act: AgenticActionItem) => {
    const loc =
      data.businessProfile?.accountType === "product_based"
        ? data.shops?.[0] || { id: 1, name: "Main Warehouse / Shop" }
        : data.sites?.[0] || { id: 1, name: "Main Project Site" };

    const newReq = {
      id: Math.floor(2000 + Math.random() * 7000),
      entityType: act.entityType,
      siteId: loc.id,
      siteName: loc.name,
      submitterName: "Dammerz Agentic AI",
      submitterRole: "AUTONOMOUS AGENT",
      rawAiInput: `[Agentic Goal] ${act.title} — ${act.reasoning}`,
      summary: act.title,
      details: act.suggestedPayload,
      aiConfidence: 0.96,
      status: "pending" as const,
      timestamp: "Just now",
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      approvalQueue: [newReq, ...prev.approvalQueue],
    }));
    showToast(`Staged "${act.title}" into Owner Approval Queue (#${newReq.id}).`);
  };

  // Active Role & Simple Local Business Mode
  const userRole: UserRole = currentUser?.role || "supervisor";
  const isSimpleMode = data.businessProfile?.businessSize === "small_local";

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser?.role !== "owner") {
      alert("Access Denied: Only the Owner can create team logins.");
      return;
    }
    if (!userForm.name || !userForm.username || !userForm.password) return;
    const exists = (data.users || []).some(
      (u) => u.username.toLowerCase() === userForm.username.trim().toLowerCase()
    );
    if (exists) {
      alert("A user with this username/email already exists.");
      return;
    }
    const newUser: UserAccount = {
      id: Date.now(),
      name: userForm.name.trim(),
      username: userForm.username.trim(),
      password: userForm.password,
      role: userForm.role,
      assignedSite: userForm.assignedSite.trim() || "All Assigned Sites",
      phone: userForm.phone.trim() || "+91 98000 00000",
      status: "active",
      createdAt: new Date().toISOString().split("T")[0],
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      users: [...(prev.users || [defaultOwnerAccount]), newUser],
    }));
    setUserForm({ name: "", username: "", password: "", role: "supervisor", assignedSite: "", phone: "" });
    setModalOpen("none");
  };

  const handleToggleUserStatus = (userId: number) => {
    if (currentUser?.role !== "owner" || userId === currentUser.id) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      users: (prev.users || []).map((u) =>
        u.id === userId ? { ...u, status: u.status === "active" ? ("disabled" as const) : ("active" as const) } : u
      ),
    }));
  };

  const handleDeleteUser = (userId: number) => {
    if (currentUser?.role !== "owner" || userId === currentUser.id) return;
    if (!confirm("Delete this user login permanently?")) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      users: (prev.users || []).filter((u) => u.id !== userId),
    }));
  };

  // Voice Note Dictation Simulator
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voicePresetSelected, setVoicePresetSelected] = useState<string>("");

  // Live Telephony Call Simulation
  const [isCallAudioActive, setIsCallAudioActive] = useState(false);
  const [callTimerSec, setCallTimerSec] = useState(0);

  // Form States
  const [siteForm, setSiteForm] = useState({
    name: "",
    code: "",
    clientName: "",
    location: "",
    city: "",
    state: "",
    budget: "",
    managerName: "",
  });

  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    code: "",
    type: "central_hub" as "central_hub" | "site_store",
    location: "",
    city: "",
    managerName: "",
    contactPhone: "",
    capacitySqft: "",
  });

  const [inventoryForm, setInventoryForm] = useState({
    siteId: "",
    name: "",
    category: "Cement",
    unit: "Bags",
    currentStock: "",
    minThreshold: "50",
    unitCost: "",
  });

  const [saleForm, setSaleForm] = useState({
    siteId: "",
    invoiceNumber: "",
    clientName: "",
    amount: "",
    paymentStatus: "unpaid" as "paid" | "partial" | "unpaid",
    dueDate: "",
  });

  const [purchaseForm, setPurchaseForm] = useState({
    siteId: "",
    poNumber: "",
    vendorName: "",
    vendorGstin: "",
    itemsSummary: "",
    totalAmount: "",
    paymentStatus: "pending" as "paid" | "pending" | "advance_paid",
    deliveryStatus: "ordered" as "ordered" | "in_transit" | "delivered",
  });

  const [staffForm, setStaffForm] = useState({
    siteId: "",
    name: "",
    roleType: "daily_labor" as "monthly_staff" | "daily_labor" | "contractor_team",
    trade: "Mason",
    phone: "",
    dailyWage: "",
    monthlySalary: "",
  });

  const [vendorForm, setVendorForm] = useState({
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    gstin: "",
    category: "TMT Steel & Iron",
    city: "",
    rating: "4.8",
  });

  const [tenderForm, setTenderForm] = useState({
    title: "",
    tenderNumber: "",
    authority: "CPWD",
    estimatedValue: "",
    emdAmount: "",
    deadline: "",
    status: "draft" as "draft" | "submitted" | "technical_eval" | "awarded" | "rejected",
  });

  const [dprForm, setDprForm] = useState({
    siteId: "",
    date: new Date().toISOString().split("T")[0],
    weather: "Clear / 28°C",
    laborCount: "",
    machineryActive: "",
    workCompleted: "",
    blockers: "",
    engineerName: "",
  });

  // AI Chatbot State for Site Staff
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: "user" | "ai"; text: string; time: string; queuedItem?: MockState["approvalQueue"][number] }>
  >([
    {
      sender: "ai",
      text: "Namaste Engineer! I am your AI Site Assistant. Speak or type your site updates (e.g. cement inward, labor attendance, slab progress). I will sort all fields and queue them for Owner approval before updating the database.",
      time: "09:00 AM",
    },
  ]);
  const [isAiChatLoading, setIsAiChatLoading] = useState(false);

  // WhatsApp Console State
  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappLogs, setWhatsappLogs] = useState<
    Array<{ from: string; text: string; time: string; isOwner: boolean }>
  >([
    {
      from: "Owner",
      text: "Show me today's sales and stock status",
      time: "10:15 AM",
      isOwner: true,
    },
    {
      from: "DAMMERZ WHATSAPP AGENT",
      text: "📊 Connect your WhatsApp number above to receive your live CRM welcome message & manage sales, stock, attendance, and approvals from WhatsApp.",
      time: "10:15 AM",
      isOwner: false,
    },
  ]);

  // AI Multi-Agent State
  const [agentTab, setAgentTab] = useState<"research" | "calling" | "meta_ads">("research");

  // Market Research Agent State
  const [researchKeyword, setResearchKeyword] = useState("High Rise Civil Structural Contractors");
  const [researchCity, setResearchCity] = useState("Delhi NCR & Gurugram");
  const [includeIndiaMart, setIncludeIndiaMart] = useState(true);
  const [isResearchLoading, setIsResearchLoading] = useState(false);
  const [researchDossier, setResearchDossier] = useState<ResearchDossier | null>(null);

  // Calling Agent State
  const [callLeadName, setCallLeadName] = useState("Apex Infra Procurement (Sanjay Mehta)");
  const [callLeadPhone, setCallLeadPhone] = useState("+91 98711 22345");
  const [callRequirement, setCallRequirement] = useState("400 Tons Fe550D TMT Steel and RMC supply");
  const [isCallLoading, setIsCallLoading] = useState(false);
  const [callResult, setCallResult] = useState<CallSimulationResult | null>(null);

  // Meta Ads Agent State
  const [videoTitle, setVideoTitle] = useState("Site Drone Tour - 120 Acre Luxury Township Foundation");
  const [adPrompt, setAdPrompt] = useState(
    "Instagram Reel ad targeting luxury builders, architects, and high-net-worth real estate investors in Delhi NCR highlighting on-time delivery and German formwork technology."
  );
  const [adBudget, setAdBudget] = useState(2500);
  const [isMetaLoading, setIsMetaLoading] = useState(false);
  const [metaAdResult, setMetaAdResult] = useState<MetaAdGenerationResult | null>(null);

  // 1. Handle Owner Approval / Rejection (Strictly Owner Only)
  const handleApprovalAction = async (id: number, action: "approve" | "reject") => {
    if (currentUser?.role !== "owner") {
      alert("Access Denied: Only the Owner can approve or reject requests.");
      return;
    }
    try {
      const itemToApprove = data.approvalQueue.find((q) => q.id === id);
      if (!itemToApprove) return;

      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalId: id, action }),
      });
      const result = await res.json();

      if (result.success) {
        updateStateAndPersist((prev) => {
          const updatedQueue = prev.approvalQueue.map((item) =>
            item.id === id ? { ...item, status: action === "approve" ? ("approved" as const) : ("rejected" as const) } : item
          );

          let updatedInventory = prev.inventory;
          let updatedStaff = prev.staff;
          let updatedSales = prev.sales;
          let updatedPurchases = prev.purchases;
          let updatedDpr = prev.dailyReports;
          const details = (itemToApprove.details || {}) as Record<string, unknown>;

          if (action === "approve") {
            if (itemToApprove.entityType === "inventory_log") {
              const rawText = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
              const qtyMatch = rawText.match(/\b(\d+(?:\.\d+)?)\b/);
              const qty = Number(details.quantity || details.qty || (qtyMatch ? qtyMatch[1] : 50)) || 50;
              const isOutward =
                String(details.type || "").toLowerCase() === "outward" ||
                /\b(outward|issued|used|dispatched|lag gaya|nikala)\b/i.test(rawText);
              const itemNameRaw = String(
                details.item || details.itemName || details.material || itemToApprove.summary || "Material Item"
              ).trim();
              const itemTokens = itemNameRaw
                .toLowerCase()
                .split(/\s+/)
                .filter((t) => t.length > 2 && !["bags", "tons", "inward", "outward", "received", "from"].includes(t));

              let matchedExisting = false;
              updatedInventory = prev.inventory.map((inv) => {
                const invNameLower = inv.name.toLowerCase();
                const nameMatches =
                  invNameLower.includes(itemNameRaw.toLowerCase()) ||
                  itemTokens.some((tok) => invNameLower.includes(tok));
                if (nameMatches && (inv.siteId === itemToApprove.siteId || !matchedExisting)) {
                  matchedExisting = true;
                  const nextStock = Math.max(0, inv.currentStock + (isOutward ? -qty : qty));
                  return {
                    ...inv,
                    currentStock: nextStock,
                    status: nextStock <= inv.minThreshold ? ("low_stock" as const) : ("healthy" as const),
                  };
                }
                return inv;
              });

              if (!matchedExisting) {
                const unitStr = String(details.unit || (rawText.toLowerCase().includes("ton") ? "Tons" : rawText.toLowerCase().includes("bag") ? "Bags" : "Units"));
                const newStock = isOutward ? 0 : qty;
                updatedInventory = [
                  {
                    id: Date.now(),
                    siteId: itemToApprove.siteId,
                    siteName: itemToApprove.siteName,
                    name: itemNameRaw.length > 48 ? `${itemNameRaw.slice(0, 45)}...` : itemNameRaw,
                    category: itemNameRaw.toLowerCase().includes("steel")
                      ? "TMT Steel"
                      : itemNameRaw.toLowerCase().includes("cement")
                        ? "Cement"
                        : "Materials",
                    unit: unitStr,
                    currentStock: newStock,
                    minThreshold: Math.max(10, Math.round(qty * 0.2)),
                    unitCost: Number(details.unitCost || 420),
                    status: "healthy" as const,
                  },
                  ...prev.inventory,
                ];
              }
            } else if (itemToApprove.entityType === "attendance") {
              const rawAndSummary = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`.toLowerCase();
              const statusFromDetails = String(details.attendanceStatus || "").toLowerCase();
              const targetStatus: "present" | "half_day" | "absent" =
                statusFromDetails === "absent" || /\b(absent|chutti|nahi aaya)\b/i.test(rawAndSummary)
                  ? "absent"
                  : statusFromDetails === "half_day" || /\b(half\s*day|aadha din)\b/i.test(rawAndSummary)
                    ? "half_day"
                    : "present";

              const dayFromDetails = Number(details.dayOfMonth || 0);
              const dayRegexMatch = rawAndSummary.match(/(\d{1,2})\s*(?:tareek|tarikh|tareekh|date|th|st|nd|rd)/i);
              const parsedDay = dayFromDetails >= 1 && dayFromDetails <= 31
                ? dayFromDetails
                : dayRegexMatch
                  ? Number(dayRegexMatch[1])
                  : 0;
              const targetDateKey =
                parsedDay >= 1 && parsedDay <= 31
                  ? `${currentYearMonth}-${String(parsedDay).padStart(2, "0")}`
                  : todayIsoDate;

              const staffNameHint = String(details.staffName || "").trim().toLowerCase();
              const matchedStaff = prev.staff.find((st) => {
                const stLower = st.name.toLowerCase();
                const stClean = stLower.replace(/^er\.\s*/i, "").trim();
                if (staffNameHint && (stLower.includes(staffNameHint) || staffNameHint.includes(stClean))) {
                  return true;
                }
                return rawAndSummary.includes(stLower) || (stClean.length > 3 && rawAndSummary.includes(stClean));
              });

              if (matchedStaff) {
                updatedStaff = prev.staff.map((st) =>
                  st.id === matchedStaff.id
                    ? {
                      ...st,
                      attendanceToday: targetDateKey === todayIsoDate ? targetStatus : st.attendanceToday,
                      attendanceLog: {
                        ...(st.attendanceLog || {}),
                        [targetDateKey]: targetStatus,
                      },
                    }
                    : st
                );
              } else {
                const presentCount = Number(details.presentCount || 1);
                updatedStaff = [
                  {
                    id: Date.now(),
                    siteId: itemToApprove.siteId,
                    siteName: itemToApprove.siteName,
                    name: staffNameHint
                      ? String(details.staffName)
                      : `${String(details.trade || "Site Labor Gang")} (${presentCount} Present)`,
                    roleType: "daily_labor" as const,
                    trade: String(details.trade || "Mason / Helper"),
                    phone: "+91 98000 00000",
                    dailyWage: 650,
                    attendanceToday: targetStatus,
                    attendanceLog: { [targetDateKey]: targetStatus },
                  },
                  ...prev.staff,
                ];
              }
            } else if (itemToApprove.entityType === "sales") {
              const total = Number(details.totalAmount || 25000);
              const tax = Math.round(total * (18 / 118));
              updatedSales = [
                {
                  id: Date.now(),
                  invoiceNumber: `INV-AI-${Math.floor(1000 + Math.random() * 9000)}`,
                  siteId: itemToApprove.siteId,
                  siteName: itemToApprove.siteName,
                  clientName: String(details.clientName || "AI Logged Customer"),
                  amount: total - tax,
                  taxGst: tax,
                  totalAmount: total,
                  paymentStatus: "unpaid" as const,
                  dueDate: new Date().toISOString().split("T")[0],
                },
                ...prev.sales,
              ];
            } else if (itemToApprove.entityType === "purchase_order") {
              const total = Number(details.totalAmount || 50000);
              updatedPurchases = [
                {
                  id: Date.now(),
                  poNumber: `PO-AI-${Math.floor(1000 + Math.random() * 9000)}`,
                  siteId: itemToApprove.siteId,
                  siteName: itemToApprove.siteName,
                  vendorName: String(details.vendorName || "AI Logged Supplier"),
                  vendorGstin: "27AABCU9603R1ZM",
                  itemsSummary: itemToApprove.summary,
                  totalAmount: total,
                  paymentStatus: "pending" as const,
                  deliveryStatus: "ordered" as const,
                },
                ...prev.purchases,
              ];
            } else if (itemToApprove.entityType === "daily_progress") {
              updatedDpr = [
                {
                  id: Date.now(),
                  siteId: itemToApprove.siteId,
                  siteName: itemToApprove.siteName,
                  date: new Date().toISOString().split("T")[0],
                  weather: "Clear",
                  laborCount: Number(details.laborCount || 20),
                  machineryActive: "Standard Site Equipment",
                  workCompleted: itemToApprove.summary,
                  blockers: "None",
                  engineerName: itemToApprove.submitterName,
                  approvalStatus: "approved" as const,
                },
                ...prev.dailyReports,
              ];
            }
          }

          return {
            ...prev,
            approvalQueue: updatedQueue,
            inventory: updatedInventory,
            staff: updatedStaff,
            sales: updatedSales,
            purchases: updatedPurchases,
            dailyReports: updatedDpr,
          };
        });
        showToast(
          action === "approve"
            ? `Request #${id} approved and saved to database.`
            : `Request #${id} declined.`
        );
        triggerMotionConfirm(
          action === "approve" ? "approved" : "declined",
          action === "approve" ? "CONFIRMED & APPROVED" : "REQUEST DECLINED",
          action === "approve"
            ? `Request #${id} committed to live database`
            : `Request #${id} has been declined`
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditApprovalModal = (item: MockState["approvalQueue"][0]) => {
    if (currentUser?.role !== "owner") {
      alert("Access Denied: Only the Owner can edit approval requests.");
      return;
    }
    const d = (item.details || {}) as Record<string, unknown>;
    setEditingApprovalId(item.id);
    setApprovalEditForm({
      summary: item.summary,
      siteName: item.siteName,
      item: String(d.item || d.itemName || d.material || ""),
      quantity: d.quantity !== undefined ? String(d.quantity) : d.presentCount !== undefined ? String(d.presentCount) : "",
      totalAmount: d.totalAmount !== undefined ? String(d.totalAmount) : "",
      partyName: String(d.staffName || d.clientName || d.vendorName || ""),
    });
    setApprovalEditError("");
    setModalOpen("edit_approval");
  };

  const handleSaveApprovalEdit = async (andApprove = false) => {
    if (currentUser?.role !== "owner" || !editingApprovalId) return;

    const targetId = editingApprovalId;
    updateStateAndPersist((prev) => ({
      ...prev,
      approvalQueue: prev.approvalQueue.map((q) => {
        if (q.id !== targetId) return q;
        const nextDetails: Record<string, unknown> = { ...(q.details || {}) };
        if (approvalEditForm.item.trim()) nextDetails.item = approvalEditForm.item.trim();
        if (approvalEditForm.quantity.trim()) {
          const numQty = Number(approvalEditForm.quantity);
          if (q.entityType === "attendance") nextDetails.presentCount = numQty;
          else nextDetails.quantity = numQty;
        }
        if (approvalEditForm.totalAmount.trim()) nextDetails.totalAmount = Number(approvalEditForm.totalAmount);
        if (approvalEditForm.partyName.trim()) {
          if (q.entityType === "attendance") nextDetails.staffName = approvalEditForm.partyName.trim();
          else if (q.entityType === "sales") nextDetails.clientName = approvalEditForm.partyName.trim();
          else nextDetails.vendorName = approvalEditForm.partyName.trim();
        }
        return {
          ...q,
          summary: approvalEditForm.summary.trim() || q.summary,
          siteName: approvalEditForm.siteName.trim() || q.siteName,
          details: nextDetails,
        };
      }),
    }));
    setModalOpen("none");
    setEditingApprovalId(null);

    if (andApprove) {
      await handleApprovalAction(targetId, "approve");
    } else {
      showToast(`Request #${targetId} updated by Owner.`);
    }
  };

  // 2. Handle Site Staff AI Chat submission
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isAiChatLoading) return;

    const userText = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [
      ...prev,
      { sender: "user", text: userText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
    ]);
    setIsAiChatLoading(true);

    try {
      const targetList =
        data.businessProfile?.accountType === "product_based"
          ? (data.shops || []).map((s) => ({ id: s.id, name: s.name }))
          : data.sites.map((s) => ({ id: s.id, name: s.name }));
      const chosen =
        targetList.find((x) => String(x.id) === chatSiteId) ||
        targetList[0] || { id: 1, name: data.businessProfile?.companyName || "Main Location" };
      const subName = currentUser?.name || "Site Team Member";
      const subRole = userRole.replace("_", " ").toUpperCase();

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          submitterName: subName,
          submitterRole: subRole,
          siteId: chosen.id,
          siteName: chosen.name,
          ownerPhone: data.businessProfile?.phone,
        }),
      });
      const result = await res.json();

      if (result.success && result.queuedItem) {
        updateStateAndPersist((prev) => ({
          ...prev,
          approvalQueue: [result.queuedItem, ...prev.approvalQueue],
        }));

        setChatMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: `✅ ${result.aiResponse}\n\n[Record #${result.queuedItem.id} Staged for Owner Confirmation]`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            queuedItem: result.queuedItem,
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiChatLoading(false);
    }
  };

  // 3. Handle WhatsApp AI Agent Chat (Owner <-> WhatsApp AI Agent)
  const handleSendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsappInput.trim() || isWhatsappAgentLoading) return;

    const msg = whatsappInput.trim();
    const ownerPhone = whatsappOwnerPhone || data.businessProfile?.phone || "";
    setWhatsappInput("");
    setWhatsappLogs((prev) => [
      ...prev,
      {
        from: `${ownerPhone || "Owner"} (You)`,
        text: msg,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isOwner: true,
      },
    ]);

    const pushBotReply = (replyText: string) => {
      setWhatsappLogs((prev) => [
        ...prev,
        {
          from: "DAMMERZ WHATSAPP AGENT",
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isOwner: false,
        },
      ]);
    };

    if (/^APPROVE\s+ALL$/i.test(msg)) {
      if (currentUser?.role !== "owner") {
        pushBotReply("⛔ Restricted Action: Only the Owner login can approve pending requests.");
        return;
      }
      const pendingItems = data.approvalQueue.filter((q) => q.status === "pending");
      pendingItems.forEach((q) => handleApprovalAction(q.id, "approve"));
      pushBotReply(`✅ Batch Confirmed: All ${pendingItems.length} pending requests have been APPROVED and synced to your live database!`);
      return;
    }

    const approveMatch = msg.match(/^APPROVE\s+#?(\d+)/i);
    if (approveMatch) {
      if (currentUser?.role !== "owner") {
        pushBotReply("⛔ Restricted Action: Only the Owner login can approve pending requests.");
        return;
      }
      const id = parseInt(approveMatch[1], 10);
      handleApprovalAction(id, "approve");
      pushBotReply(`✅ Status Updated: Request #${id} has been APPROVED and committed to the live database.`);
      return;
    }

    const rejectMatch = msg.match(/^REJECT\s+#?(\d+)/i);
    if (rejectMatch) {
      if (currentUser?.role !== "owner") {
        pushBotReply("⛔ Restricted Action: Only the Owner login can decline pending requests.");
        return;
      }
      const id = parseInt(rejectMatch[1], 10);
      handleApprovalAction(id, "reject");
      pushBotReply(`❌ Status Updated: Request #${id} has been DECLINED.`);
      return;
    }

    // Route through live Gemini WhatsApp AI Agent (& optionally send to connected WhatsApp phone)
    setIsWhatsappAgentLoading(true);
    try {
      const lowStockNames = data.inventory
        .filter((i) => i.currentStock <= i.minThreshold)
        .map((i) => `${i.name} (${i.currentStock} ${i.unit})`);
      const res = await fetch("/api/whatsapp/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          ownerPhone,
          sendToWhatsapp: whatsappSyncToPhone && Boolean(ownerPhone),
          crmContext: {
            companyName: data.businessProfile?.companyName,
            totalSalesInr,
            totalPurchasesInr,
            inventoryCount: data.inventory.length,
            staffCount: data.staff.length,
            inventoryNames: data.inventory.map((i) => `${i.name} (${i.currentStock} ${i.unit})`),
            staffNames: data.staff.map((s) => `${s.name} (${s.attendanceToday})`),
            lowStockNames,
            pendingApprovals: data.approvalQueue
              .filter((q) => q.status === "pending")
              .map((q) => ({ id: q.id, summary: q.summary, entityType: q.entityType })),
          },
        }),
      });
      const result = await res.json();
      if (result.success && result.reply) {
        const mut = result.mutation;
        if (mut && mut.action && mut.action !== "none") {
          const loc =
            data.businessProfile?.accountType === "product_based"
              ? data.shops?.[0] || { id: 1, name: data.businessProfile?.companyName || "Main Shop" }
              : data.sites?.[0] || { id: 1, name: data.businessProfile?.companyName || "Main Site" };

          if (mut.action === "add_inventory" && mut.itemName) {
            const qty = Number(mut.quantity) || 1;
            const unitStr = mut.unit || "Units";
            const itemLower = mut.itemName.toLowerCase();
            updateStateAndPersist((prev) => {
              const idx = prev.inventory.findIndex((i) => i.name.toLowerCase().includes(itemLower));
              if (idx >= 0) {
                const copy = [...prev.inventory];
                copy[idx] = { ...copy[idx], currentStock: copy[idx].currentStock + qty };
                return { ...prev, inventory: copy };
              }
              return {
                ...prev,
                inventory: [
                  {
                    id: Date.now(),
                    siteId: loc.id,
                    siteName: loc.name,
                    name: mut.itemName!,
                    category: itemLower.includes("steel") ? "TMT Steel" : itemLower.includes("cement") ? "Cement" : "Materials",
                    unit: unitStr,
                    currentStock: qty,
                    minThreshold: Math.max(10, Math.round(qty * 0.2)),
                    unitCost: Number(mut.unitCost) || 400,
                    status: "healthy" as const,
                  },
                  ...prev.inventory,
                ],
              };
            });
          } else if (mut.action === "add_sale" && (mut.amount || mut.itemsSummary)) {
            const totalAmt = Number(mut.amount) || 0;
            const baseAmt = Math.round(totalAmt / 1.18);
            const gstAmt = totalAmt - baseAmt;
            updateStateAndPersist((prev) => ({
              ...prev,
              sales: [
                {
                  id: Date.now(),
                  siteId: loc.id,
                  siteName: loc.name,
                  invoiceNumber: `INV-${String(Date.now()).slice(-4)}`,
                  clientName: mut.partyName || "WhatsApp Customer",
                  amount: baseAmt,
                  taxGst: gstAmt,
                  totalAmount: totalAmt,
                  paymentStatus: "paid",
                  dueDate: new Date().toISOString().split("T")[0],
                },
                ...prev.sales,
              ],
            }));
          } else if (mut.action === "add_purchase" && (mut.amount || mut.itemsSummary)) {
            const totalAmt = Number(mut.amount) || 0;
            updateStateAndPersist((prev) => ({
              ...prev,
              purchases: [
                {
                  id: Date.now(),
                  siteId: loc.id,
                  siteName: loc.name,
                  poNumber: `PO-${String(Date.now()).slice(-4)}`,
                  vendorName: mut.partyName || "Supplier",
                  vendorGstin: "07AAACS0000F1Z0",
                  itemsSummary: mut.itemsSummary || "Materials via WhatsApp Agent",
                  totalAmount: totalAmt,
                  paymentStatus: "pending",
                  deliveryStatus: "delivered",
                },
                ...prev.purchases,
              ],
            }));
          } else if (mut.action === "mark_attendance" && mut.staffName) {
            const targetLower = mut.staffName.toLowerCase();
            const status = mut.attendanceStatus || "present";
            const matched = data.staff.find((s) => s.name.toLowerCase().includes(targetLower));
            if (matched) {
              handleSetStaffAttendance(matched.id, todayIsoDate, status);
            }
          }
        }

        const suffix = result.deliveredToPhone
          ? `\n\n📲 Sent to your WhatsApp (${ownerPhone})`
          : result.deliveryError
            ? `\n\n⚠️ WhatsApp delivery note: ${result.deliveryError}`
            : "";
        pushBotReply(`${result.reply}${suffix}`);
      } else {
        pushBotReply(`⚠️ ${result.error || "Unable to reach WhatsApp AI Agent."}`);
      }
    } catch {
      pushBotReply("⚠️ Network error reaching WhatsApp AI Agent.");
    } finally {
      setIsWhatsappAgentLoading(false);
    }
  };

  // 4. Run Market Research Agent
  const handleRunMarketResearch = async () => {
    setIsResearchLoading(true);
    try {
      const res = await fetch("/api/ai/market-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword: researchKeyword,
          city: researchCity,
          includeIndiaMart,
        }),
      });
      const result = await res.json();
      if (result.success) {
        setResearchDossier(result.dossier);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsResearchLoading(false);
    }
  };

  // 5. Run Calling Agent
  const handleRunCallingAgent = async () => {
    setIsCallLoading(true);
    try {
      const res = await fetch("/api/ai/calling-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadName: callLeadName,
          phone: callLeadPhone,
          requirement: callRequirement,
          offering: "Direct manufacturer supply, GST compliance, 24-hr site delivery",
        }),
      });
      const result = await res.json();
      if (result.success) {
        setCallResult(result.callResult);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCallLoading(false);
    }
  };

  // 6. Run Meta Ads Agent
  const handleRunMetaAds = async () => {
    setIsMetaLoading(true);
    try {
      const res = await fetch("/api/ai/meta-ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTitle,
          prompt: adPrompt,
          city: "Delhi NCR, Gurugram, Noida",
          dailyBudget: adBudget,
        }),
      });
      const result = await res.json();
      if (result.success) {
        setMetaAdResult(result.adResult);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsMetaLoading(false);
    }
  };

  // CSV Exporters for Sales & Purchases
  const exportSalesCSV = () => {
    if (data.sales.length === 0) {
      alert("No sales records available to export.");
      return;
    }
    const headers = ["Invoice Number", "Client Name", "Site", "Base Amount (INR)", "GST 18% (INR)", "Total Amount (INR)", "Payment Status", "Due Date"];
    const rows = data.sales.map((s) => [
      s.invoiceNumber,
      `"${s.clientName.replace(/"/g, '""')}"`,
      `"${s.siteName.replace(/"/g, '""')}"`,
      s.amount,
      s.taxGst,
      s.totalAmount,
      s.paymentStatus,
      s.dueDate,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sales_Ledger_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPurchasesCSV = () => {
    if (data.purchases.length === 0) {
      alert("No purchase records available to export.");
      return;
    }
    const headers = ["PO Number", "Vendor Name", "Vendor GSTIN", "Site", "Materials Summary", "Total Amount (INR)", "Payment Status", "Delivery Status"];
    const rows = data.purchases.map((p) => [
      p.poNumber,
      `"${p.vendorName.replace(/"/g, '""')}"`,
      p.vendorGstin,
      `"${p.siteName.replace(/"/g, '""')}"`,
      `"${p.itemsSummary.replace(/"/g, '""')}"`,
      p.totalAmount,
      p.paymentStatus,
      p.deliveryStatus,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Purchases_Ledger_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Creation Submissions
  const handleCreateSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteForm.name || !siteForm.code) return;
    const newSite = {
      id: Date.now(),
      name: siteForm.name,
      code: siteForm.code.toUpperCase(),
      clientName: siteForm.clientName || "Direct Client",
      location: siteForm.location || "Site Location",
      city: siteForm.city || "Delhi NCR",
      state: siteForm.state || "India",
      budget: Number(siteForm.budget) || 10000000,
      spent: 0,
      status: "in_progress" as const,
      progressPercent: 5,
      managerName: siteForm.managerName || "Vikram Malhotra",
      activeLabor: 0,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sites: [newSite, ...prev.sites],
    }));
    setSiteForm({ name: "", code: "", clientName: "", location: "", city: "", state: "", budget: "", managerName: "" });
    setModalOpen("none");
  };

  const handleCreateWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseForm.name.trim()) return;
    const newWarehouse = {
      id: Date.now(),
      name: warehouseForm.name.trim(),
      code: warehouseForm.code.trim().toUpperCase() || `WH-${Math.floor(100 + Math.random() * 900)}`,
      type: warehouseForm.type,
      location: warehouseForm.location.trim() || "Main Godown / Yard",
      city: warehouseForm.city.trim() || data.businessProfile?.city || "Delhi NCR",
      managerName: warehouseForm.managerName.trim() || data.businessProfile?.ownerName || "Store In-Charge",
      contactPhone: warehouseForm.contactPhone.trim() || data.businessProfile?.phone || "+91 98000 00000",
      capacitySqft: Number(warehouseForm.capacitySqft) || 5000,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      warehouses: [newWarehouse, ...(prev.warehouses || [])],
    }));
    setWarehouseForm({
      name: "",
      code: "",
      type: "central_hub",
      location: "",
      city: "",
      managerName: "",
      contactPhone: "",
      capacitySqft: "",
    });
    setModalOpen("none");
    triggerMotionConfirm("saved", "WAREHOUSE ADDED", `${newWarehouse.name} (${newWarehouse.code}) added & synced`);
  };

  const handleDeleteWarehouse = (whId: number, whName: string) => {
    if (!confirm(`Delete warehouse "${whName}"?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      warehouses: (prev.warehouses || []).filter((w) => w.id !== whId),
    }));
    if (selectedWarehouseFilter === whId) {
      setSelectedWarehouseFilter("all");
    }
    triggerMotionConfirm("saved", "WAREHOUSE REMOVED", `${whName} deleted`);
  };

  const handleCreateInventory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inventoryForm.name) return;
    const isProduct = data.businessProfile?.accountType === "product_based";
    const rawLoc = inventoryForm.siteId.trim();
    const isWhTarget = rawLoc.startsWith("wh:");
    let resolvedSiteId = 1;
    let resolvedSiteName = isProduct ? "Main Shop" : "Main Site";
    let resolvedWarehouseId: number | undefined;
    let resolvedWarehouseName: string | undefined;

    if (isWhTarget) {
      const whId = Number(rawLoc.slice(3)) || (data.warehouses || [])[0]?.id || 1;
      const targetWh = (data.warehouses || []).find((w) => w.id === whId);
      resolvedSiteId = whId;
      resolvedSiteName = targetWh?.name || "Main Warehouse";
      resolvedWarehouseId = whId;
      resolvedWarehouseName = targetWh?.name || "Main Warehouse";
    } else {
      const cleanId = rawLoc.startsWith("loc:") ? rawLoc.slice(4) : rawLoc;
      const parsedId = Number(cleanId) || 0;
      const fallbackLocId = isProduct ? data.shops?.[0]?.id : data.sites[0]?.id;
      if (parsedId > 0) {
        resolvedSiteId = parsedId;
        const targetLoc = isProduct
          ? (data.shops || []).find((s) => s.id === parsedId)
          : data.sites.find((s) => s.id === parsedId);
        resolvedSiteName = targetLoc?.name || resolvedSiteName;
      } else if (fallbackLocId) {
        resolvedSiteId = fallbackLocId;
        const targetLoc = isProduct
          ? (data.shops || []).find((s) => s.id === fallbackLocId)
          : data.sites.find((s) => s.id === fallbackLocId);
        resolvedSiteName = targetLoc?.name || resolvedSiteName;
      } else if ((data.warehouses || []).length > 0) {
        const firstWh = data.warehouses[0];
        resolvedSiteId = firstWh.id;
        resolvedSiteName = firstWh.name;
        resolvedWarehouseId = firstWh.id;
        resolvedWarehouseName = firstWh.name;
      }
    }

    const qty = Number(inventoryForm.currentStock) || 0;
    const threshold = Number(inventoryForm.minThreshold) || 10;
    const computedStatus: "healthy" | "low_stock" | "critical" =
      qty === 0 ? "critical" : qty <= threshold ? "low_stock" : "healthy";
    const newItem = {
      id: Date.now(),
      siteId: resolvedSiteId,
      siteName: resolvedSiteName,
      warehouseId: resolvedWarehouseId,
      warehouseName: resolvedWarehouseName,
      name: inventoryForm.name,
      category: inventoryForm.category,
      unit: inventoryForm.unit || "Pcs",
      currentStock: qty,
      minThreshold: threshold,
      unitCost: Number(inventoryForm.unitCost) || 0,
      status: computedStatus,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: [newItem, ...prev.inventory],
    }));
    setInventoryForm({ siteId: "", name: "", category: "Cement", unit: "Bags", currentStock: "", minThreshold: "50", unitCost: "" });
    setModalOpen("none");
    triggerMotionConfirm("saved", "STOCK ITEM ADDED", `${newItem.name} (${newItem.currentStock} ${newItem.unit})`);
  };

  const handleQuickAdjustStock = (itemId: number, delta: number) => {
    if (!delta) return;
    let updatedName = "";
    let updatedQty = 0;
    let updatedUnit = "";
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.id !== itemId) return item;
        const nextQty = Math.max(0, item.currentStock + delta);
        const nextStatus: "healthy" | "low_stock" | "critical" =
          nextQty === 0 ? "critical" : nextQty <= item.minThreshold ? "low_stock" : "healthy";
        updatedName = item.name;
        updatedQty = nextQty;
        updatedUnit = item.unit;
        return { ...item, currentStock: nextQty, status: nextStatus };
      }),
    }));
    if (updatedName) {
      showToast(`${updatedName}: ${updatedQty} ${updatedUnit} (${delta > 0 ? `+${delta}` : delta})`);
    }
  };

  const handleDeleteInventoryItem = (itemId: number, itemName: string) => {
    if (userRole !== "owner") {
      showToast("Only the Owner can delete stock items.");
      return;
    }
    if (!confirm(`Remove "${itemName}" from your stock list?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((item) => item.id !== itemId),
    }));
    showToast(`Removed ${itemName}`);
  };

  const handleMarkSalePaid = (saleId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === saleId ? { ...s, paymentStatus: "paid" as const } : s)),
    }));
    showToast("Payment received (Jama) — Invoice marked Paid!");
  };

  const handleMarkPurchasePaid = (poId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) => (p.id === poId ? { ...p, paymentStatus: "paid" as const } : p)),
    }));
    showToast("Supplier bill marked Paid!");
  };

  const handleSaveInventoryEdit = (itemId: number) => {
    const newCost = Number(inventoryEditForm.unitCost);
    const newMin = Number(inventoryEditForm.minThreshold);
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.id !== itemId) return item;
        const unitCost = Number.isFinite(newCost) && newCost >= 0 ? newCost : item.unitCost;
        const minThreshold = Number.isFinite(newMin) && newMin >= 0 ? newMin : item.minThreshold;
        const status: "healthy" | "low_stock" | "critical" =
          item.currentStock === 0 ? "critical" : item.currentStock <= minThreshold ? "low_stock" : "healthy";
        return { ...item, unitCost, minThreshold, status };
      }),
    }));
    setEditingInventoryId(null);
    showToast("Item rate & alert level updated!");
  };

  const handleCreateSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleForm.amount) return;
    const isProduct = data.businessProfile?.accountType === "product_based";
    const amt = Number(saleForm.amount) || 0;
    const tax = isSimpleMode ? 0 : Math.round(amt * 0.18);
    const sId = Number(saleForm.siteId) || (isProduct ? data.shops?.[0]?.id : data.sites[0]?.id) || 1;
    const targetLoc = isProduct
      ? (data.shops || []).find((s) => s.id === sId)
      : data.sites.find((s) => s.id === sId);
    const invNo = saleForm.invoiceNumber.trim() || `INV-${String(Date.now()).slice(-4)}`;

    const newSale = {
      id: Date.now(),
      siteId: sId,
      siteName: targetLoc?.name || (isProduct ? "Main Shop" : "Main Site"),
      invoiceNumber: invNo,
      clientName: saleForm.clientName.trim() || "Walk-In Customer",
      amount: amt,
      taxGst: tax,
      totalAmount: amt + tax,
      paymentStatus: saleForm.paymentStatus,
      dueDate: saleForm.dueDate || new Date().toISOString().split("T")[0],
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: [newSale, ...prev.sales],
    }));
    setSaleForm({ siteId: "", invoiceNumber: "", clientName: "", amount: "", paymentStatus: "unpaid", dueDate: "" });
    setModalOpen("none");
    triggerMotionConfirm("saved", "SALE RECORDED", `${invNo} (₹${newSale.totalAmount.toLocaleString("en-IN")}) saved`);
  };

  const handleCreatePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseForm.poNumber || !purchaseForm.totalAmount) return;
    const isProduct = data.businessProfile?.accountType === "product_based";
    const sId =
      Number(purchaseForm.siteId) ||
      (isProduct ? data.shops?.[0]?.id || data.warehouses?.[0]?.id : data.sites[0]?.id) ||
      1;
    const targetLoc = isProduct
      ? (data.shops || []).find((s) => s.id === sId) || (data.warehouses || []).find((w) => w.id === sId)
      : data.sites.find((s) => s.id === sId);

    const newPurchase = {
      id: Date.now(),
      siteId: sId,
      siteName: targetLoc?.name || (isProduct ? "Main Shop / Godown" : "Main Site"),
      poNumber: purchaseForm.poNumber,
      vendorName: purchaseForm.vendorName || "Approved Vendor",
      vendorGstin: purchaseForm.vendorGstin || "07AAACS1234F1Z5",
      itemsSummary: purchaseForm.itemsSummary || "Materials supplied",
      totalAmount: Number(purchaseForm.totalAmount) || 0,
      paymentStatus: purchaseForm.paymentStatus,
      deliveryStatus: purchaseForm.deliveryStatus,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: [newPurchase, ...prev.purchases],
    }));
    setPurchaseForm({ siteId: "", poNumber: "", vendorName: "", vendorGstin: "", itemsSummary: "", totalAmount: "", paymentStatus: "pending", deliveryStatus: "ordered" });
    setModalOpen("none");
    triggerMotionConfirm("saved", "PURCHASE ORDER SAVED", `PO ${newPurchase.poNumber} saved & synced`);
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name) return;
    const sId = Number(staffForm.siteId) || data.sites[0]?.id || 1;
    const targetSite = data.sites.find((s) => s.id === sId);

    const newStaff = {
      id: Date.now(),
      siteId: sId,
      siteName: targetSite?.name || "Main Site",
      name: staffForm.name,
      roleType: staffForm.roleType,
      trade: staffForm.trade,
      phone: staffForm.phone || "+91 98000 00000",
      dailyWage: staffForm.dailyWage ? Number(staffForm.dailyWage) : undefined,
      monthlySalary: staffForm.monthlySalary ? Number(staffForm.monthlySalary) : undefined,
      attendanceToday: "present" as const,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: [newStaff, ...prev.staff],
    }));
    setStaffForm({ siteId: "", name: "", roleType: "daily_labor", trade: "Mason", phone: "", dailyWage: "", monthlySalary: "" });
    setModalOpen("none");
  };

  const handleCreateVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.name) return;
    const newVendor = {
      id: Date.now(),
      name: vendorForm.name,
      contactPerson: vendorForm.contactPerson || "Sales Desk",
      phone: vendorForm.phone || "+91 98000 00000",
      email: vendorForm.email || "sales@vendor.com",
      gstin: vendorForm.gstin || "07AAACS0000F1Z0",
      category: vendorForm.category,
      city: vendorForm.city || "Delhi NCR",
      rating: Number(vendorForm.rating) || 4.8,
      totalOrdersInr: 0,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      vendors: [newVendor, ...prev.vendors],
    }));
    setVendorForm({ name: "", contactPerson: "", phone: "", email: "", gstin: "", category: "TMT Steel & Iron", city: "", rating: "4.8" });
    setModalOpen("none");
  };

  const handleCreateTender = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenderForm.title || !tenderForm.tenderNumber) return;
    const newTender = {
      id: Date.now(),
      title: tenderForm.title,
      tenderNumber: tenderForm.tenderNumber,
      authority: tenderForm.authority,
      estimatedValue: Number(tenderForm.estimatedValue) || 10000000,
      emdAmount: Number(tenderForm.emdAmount) || 200000,
      deadline: tenderForm.deadline || new Date().toISOString().split("T")[0],
      status: tenderForm.status,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      tenders: [newTender, ...prev.tenders],
    }));
    setTenderForm({ title: "", tenderNumber: "", authority: "CPWD", estimatedValue: "", emdAmount: "", deadline: "", status: "draft" });
    setModalOpen("none");
  };

  const handleCreateDpr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dprForm.workCompleted) return;
    const sId = Number(dprForm.siteId) || data.sites[0]?.id || 1;
    const targetSite = data.sites.find((s) => s.id === sId);

    const newReport = {
      id: Date.now(),
      siteId: sId,
      siteName: targetSite?.name || "Main Site",
      date: dprForm.date,
      weather: dprForm.weather,
      laborCount: Number(dprForm.laborCount) || 25,
      machineryActive: dprForm.machineryActive || "None",
      workCompleted: dprForm.workCompleted,
      blockers: dprForm.blockers || "",
      engineerName: dprForm.engineerName || "Er. Site Lead",
      approvalStatus: "approved" as const,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      dailyReports: [newReport, ...prev.dailyReports],
    }));
    setDprForm({ siteId: "", date: new Date().toISOString().split("T")[0], weather: "Clear / 28°C", laborCount: "", machineryActive: "", workCompleted: "", blockers: "", engineerName: "" });
    setModalOpen("none");
  };

  // Warehouse & Accounting Handlers
  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.itemName || !transferForm.quantity) return;
    const newTransfer = {
      id: Date.now(),
      transferNo: `MTN-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      fromLocation: transferForm.fromLocation,
      toLocation: transferForm.toLocation,
      itemName: transferForm.itemName,
      quantity: Number(transferForm.quantity) || 10,
      unit: transferForm.unit,
      transferDate: new Date().toISOString().split("T")[0],
      status: "in_transit" as const,
      vehicleNo: transferForm.vehicleNo,
      challanNo: transferForm.challanNo,
      driverPhone: "+91 98711 00991",
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      stockTransfers: [newTransfer, ...(prev.stockTransfers || [])],
    }));
    setTransferForm({
      fromLocation: "Central Warehouse & Yard - Manesar",
      toLocation: "CyberCity Site Store & Shed",
      itemName: "UltraTech Super Cement (53 Grade)",
      quantity: "",
      unit: "Bags",
      vehicleNo: "HR 55 AH 7890",
      challanNo: `DC-MAN-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setModalOpen("none");
  };

  const handleReceiveTransfer = (transferId: number) => {
    updateStateAndPersist((prev) => {
      const target = (prev.stockTransfers || []).find((t) => t.id === transferId);
      if (!target) return prev;
      return {
        ...prev,
        stockTransfers: (prev.stockTransfers || []).map((t) =>
          t.id === transferId ? { ...t, status: "received" as const } : t
        ),
      };
    });
  };

  const handleCreateGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grnForm.itemName || !grnForm.quantity) return;
    const newGrn = {
      id: Date.now(),
      grnNo: `GRN-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      poNumber: grnForm.poNumber,
      vendorName: grnForm.vendorName,
      destination: grnForm.destination,
      itemName: grnForm.itemName,
      quantity: Number(grnForm.quantity) || 1,
      unit: grnForm.unit,
      date: new Date().toISOString().split("T")[0],
      qcStatus: grnForm.qcStatus,
      receivedBy: userRole === "owner" ? "Vikram Malhotra" : "Store In-Charge",
      invoiceNo: grnForm.invoiceNo,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      goodsReceiptNotes: [newGrn, ...(prev.goodsReceiptNotes || [])],
    }));
    setGrnForm({
      poNumber: "PO-2026-089",
      vendorName: "Jindal Steel & Power Ltd",
      destination: "Central Warehouse & Yard - Manesar",
      itemName: "Fe550D TMT Steel Rebars",
      quantity: "",
      unit: "Tons",
      invoiceNo: "INV-JSPL-9921",
      qcStatus: "passed",
    });
    setModalOpen("none");
  };

  const handleCreateIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.itemName || !issueForm.quantity) return;
    const newIssue = {
      id: Date.now(),
      misNo: `MIS-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      location: issueForm.location,
      contractorOrGang: issueForm.contractorOrGang,
      workPackage: issueForm.workPackage,
      itemName: issueForm.itemName,
      quantity: Number(issueForm.quantity) || 10,
      unit: issueForm.unit,
      date: new Date().toISOString().split("T")[0],
      issuedBy: userRole === "owner" ? "Vikram Malhotra" : "Site Store Lead",
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      materialIssues: [newIssue, ...(prev.materialIssues || [])],
    }));
    setIssueForm({
      location: "CyberCity Site Store & Shed",
      contractorOrGang: "Shree Ganesh Civil Subcontractors",
      workPackage: "4th Floor Structural Slab Pour",
      itemName: "UltraTech Super Cement (53 Grade)",
      quantity: "",
      unit: "Bags",
    });
    setModalOpen("none");
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherForm.debitAccount || !voucherForm.amount) return;
    const newVoucher = {
      id: Date.now(),
      voucherNo: `JV-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().split("T")[0],
      type: voucherForm.type,
      debitAccount: voucherForm.debitAccount,
      creditAccount: voucherForm.creditAccount,
      amount: Number(voucherForm.amount) || 0,
      narration: voucherForm.narration,
      referenceDoc: voucherForm.referenceDoc,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      journalVouchers: [newVoucher, ...(prev.journalVouchers || [])],
    }));
    setVoucherForm({
      type: "journal",
      debitAccount: "Raw Material Purchases - Steel (HSN 7214)",
      creditAccount: "Sundry Creditors (Jindal Steel & Power)",
      amount: "",
      narration: "Material supplies adjusted against running bill measurement",
      referenceDoc: "JV-REF-001",
    });
    setModalOpen("none");
  };

  const exportDayBookCSV = () => {
    const vouchers = data.journalVouchers || [];
    if (vouchers.length === 0) {
      alert("No journal vouchers available to export.");
      return;
    }
    const rows = vouchers.map((j) => ({
      VoucherNo: `"${j.voucherNo}"`,
      Date: `"${j.date}"`,
      Type: `"${j.type.toUpperCase()}"`,
      DebitAccount: `"${j.debitAccount}"`,
      CreditAccount: `"${j.creditAccount}"`,
      AmountINR: j.amount,
      Narration: `"${j.narration.replace(/"/g, '""')}"`,
      ReferenceDoc: `"${j.referenceDoc || ""}"`,
    }));
    const headers = "VoucherNo,Date,Type,DebitAccount,CreditAccount,AmountINR,Narration,ReferenceDoc\n";
    const csvContent = "data:text/csv;charset=utf-8," + headers + rows.map((r) => Object.values(r).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `dammerz_tally_daybook_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Shops & POS Counter Handlers
  const handleCreateShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm.name) return;
    const newShop = {
      id: Date.now(),
      name: shopForm.name,
      code: shopForm.code || `SHP-${Math.floor(100 + Math.random() * 900)}`,
      location: shopForm.location || "Main Road Depot",
      city: shopForm.city || "Delhi NCR",
      managerName: shopForm.managerName || "Counter Lead",
      phone: shopForm.phone || "+91 98000 00000",
      monthlyTurnoverInr: Number(shopForm.monthlyTurnover) || 1500000,
      status: "active" as const,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      shops: [newShop, ...(prev.shops || [])],
    }));
    setShopForm({ name: "", code: "", location: "", city: "", managerName: "", phone: "", monthlyTurnover: "" });
    setModalOpen("none");
  };

  const handleCreateShopSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posForm.totalAmount) return;
    const sId = Number(posForm.shopId) || data.shops?.[0]?.id || 1;
    const targetShop = (data.shops || []).find((s) => s.id === sId);
    const total = Number(posForm.totalAmount) || 0;
    const tax = isSimpleMode ? 0 : Math.round(total * (18 / 118));
    const billNo = `POS-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const custName = posForm.customerName.trim() || "Walk-In Customer (Nakad)";
    const soldItemId = Number(posForm.inventoryItemId || 0);
    const soldQty = Number(posForm.quantity || 0);
    let lowStockWarning = "";

    const newSale = {
      id: Date.now(),
      shopId: sId,
      shopName: targetShop?.name || "Main Shop",
      billNumber: billNo,
      customerName: custName,
      customerPhone: posForm.customerPhone || "+91 98000 00000",
      itemsSummary: posForm.itemsSummary || "Counter retail sale",
      paymentMode: posForm.paymentMode,
      taxGst: tax,
      totalAmount: total,
      date: new Date().toISOString().split("T")[0],
    };

    const creditSaleRecord =
      posForm.paymentMode === "CREDIT"
        ? {
          id: Date.now() + 1,
          siteId: sId,
          siteName: targetShop?.name || "Main Shop",
          invoiceNumber: billNo,
          clientName: custName,
          amount: total - tax,
          taxGst: tax,
          totalAmount: total,
          paymentStatus: "unpaid" as const,
          dueDate: new Date().toISOString().split("T")[0],
        }
        : null;

    updateStateAndPersist((prev) => {
      const nextInventory =
        soldItemId > 0 && soldQty > 0
          ? prev.inventory.map((item) => {
            if (item.id !== soldItemId) return item;
            const nextQty = Math.max(0, item.currentStock - soldQty);
            const nextStatus: "healthy" | "low_stock" | "critical" =
              nextQty === 0 ? "critical" : nextQty <= item.minThreshold ? "low_stock" : "healthy";
            if (nextQty <= item.minThreshold) {
              lowStockWarning = `${item.name} is now low (${nextQty} ${item.unit} left)`;
            }
            return { ...item, currentStock: nextQty, status: nextStatus };
          })
          : prev.inventory;

      return {
        ...prev,
        shopSales: [newSale, ...(prev.shopSales || [])],
        inventory: nextInventory,
        sales: creditSaleRecord ? [creditSaleRecord, ...prev.sales] : prev.sales,
      };
    });

    setPosForm({
      shopId: "",
      customerName: "",
      customerPhone: "",
      inventoryItemId: "",
      quantity: "",
      itemsSummary: "",
      paymentMode: "UPI",
      totalAmount: "",
    });
    setModalOpen("none");
    if (lowStockWarning) {
      showToast(`Bill saved & stock deducted! ⚠️ ${lowStockWarning}`);
    }
    triggerMotionConfirm("saved", "POS BILL CONFIRMED", `Bill ${newSale.billNumber} (₹${total.toLocaleString("en-IN")}) generated`);
  };

  // Customer Order Management Handlers
  const handleCreateCustomerOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.customerName.trim() || !orderForm.itemsSummary.trim() || !orderForm.totalAmount) return;
    const locId =
      Number(orderForm.shopId) || data.shops?.[0]?.id || data.warehouses?.[0]?.id || 1;
    const targetLoc =
      (data.shops || []).find((s) => s.id === locId) ||
      (data.warehouses || []).find((w) => w.id === locId);
    const total = Number(orderForm.totalAmount) || 0;
    const itemId = Number(orderForm.inventoryItemId || 0);
    const qty = Number(orderForm.quantity || 0);
    const orderNo = `ORD-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`;
    let lowStockWarning = "";

    const newOrder = {
      id: Date.now(),
      orderNumber: orderNo,
      shopId: locId,
      shopName: targetLoc?.name || "Main Store",
      customerName: orderForm.customerName.trim(),
      customerPhone: orderForm.customerPhone.trim() || "+91 98000 00000",
      deliveryAddress: orderForm.deliveryAddress.trim() || "Counter Pickup",
      itemsSummary: orderForm.itemsSummary.trim(),
      inventoryItemId: itemId > 0 ? itemId : undefined,
      quantity: qty > 0 ? qty : undefined,
      totalAmount: total,
      paymentStatus: orderForm.paymentStatus,
      orderStatus: "new_order" as const,
      orderDate: new Date().toISOString().split("T")[0],
      deliveryDate: orderForm.deliveryDate || new Date().toISOString().split("T")[0],
      channel: orderForm.channel,
    };

    updateStateAndPersist((prev) => {
      const nextInventory =
        orderForm.deductStock && itemId > 0 && qty > 0
          ? prev.inventory.map((item) => {
              if (item.id !== itemId) return item;
              const nextQty = Math.max(0, item.currentStock - qty);
              const nextStatus: "healthy" | "low_stock" | "critical" =
                nextQty === 0 ? "critical" : nextQty <= item.minThreshold ? "low_stock" : "healthy";
              if (nextQty <= item.minThreshold) {
                lowStockWarning = `${item.name} is low (${nextQty} ${item.unit} left)`;
              }
              return { ...item, currentStock: nextQty, status: nextStatus };
            })
          : prev.inventory;

      return {
        ...prev,
        customerOrders: [newOrder, ...(prev.customerOrders || [])],
        inventory: nextInventory,
      };
    });

    setOrderForm({
      shopId: "",
      customerName: "",
      customerPhone: "",
      deliveryAddress: "",
      inventoryItemId: "",
      quantity: "",
      itemsSummary: "",
      totalAmount: "",
      paymentStatus: "cod",
      channel: "WhatsApp",
      deliveryDate: new Date().toISOString().split("T")[0],
      deductStock: true,
    });
    setModalOpen("none");
    setActiveView("sales");
    setSalesTab("orders");
    if (lowStockWarning) {
      showToast(`Order ${orderNo} created! ⚠️ ${lowStockWarning}`);
    } else {
      showToast(`Order ${orderNo} saved for ${newOrder.customerName}!`);
    }
    triggerMotionConfirm("saved", "ORDER CREATED", `${orderNo} (₹${total.toLocaleString("en-IN")}) logged`);
  };

  const handleAdvanceOrderStatus = (
    orderId: number,
    nextStatus: "new_order" | "packed" | "dispatched" | "delivered" | "cancelled"
  ) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      customerOrders: (prev.customerOrders || []).map((o) =>
        o.id === orderId ? { ...o, orderStatus: nextStatus } : o
      ),
    }));
    showToast(`Order status updated to "${nextStatus.replace("_", " ")}".`);
  };

  const handleMarkOrderPaid = (orderId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      customerOrders: (prev.customerOrders || []).map((o) =>
        o.id === orderId ? { ...o, paymentStatus: "paid" as const } : o
      ),
    }));
    showToast("Order payment marked Paid!");
  };

  const handleConvertOrderToSale = (orderId: number) => {
    const order = (data.customerOrders || []).find((o) => o.id === orderId);
    if (!order || order.convertedToInvoice) return;
    const tax = isSimpleMode ? 0 : Math.round(order.totalAmount * (18 / 118));
    const invNo = `INV-${order.orderNumber.replace("ORD-", "")}`;
    const newSale = {
      id: Date.now(),
      siteId: order.shopId,
      siteName: order.shopName,
      invoiceNumber: invNo,
      clientName: order.customerName,
      amount: order.totalAmount - tax,
      taxGst: tax,
      totalAmount: order.totalAmount,
      paymentStatus: order.paymentStatus === "paid" ? ("paid" as const) : ("unpaid" as const),
      dueDate: order.deliveryDate || order.orderDate,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: [newSale, ...prev.sales],
      customerOrders: (prev.customerOrders || []).map((o) =>
        o.id === orderId ? { ...o, convertedToInvoice: invNo } : o
      ),
    }));
    showToast(`Converted ${order.orderNumber} → Invoice ${invNo}!`);
    triggerMotionConfirm("saved", "INVOICE GENERATED", `${invNo} created from ${order.orderNumber}`);
  };

  const handleUpdatePurchaseDelivery = (
    poId: number,
    nextDeliveryStatus: "ordered" | "in_transit" | "delivered"
  ) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) =>
        p.id === poId ? { ...p, deliveryStatus: nextDeliveryStatus } : p
      ),
    }));
    showToast(`Purchase Order marked ${nextDeliveryStatus.replace("_", " ")}.`);
  };

  // Filtered Inventory (by Site & Warehouse/Godown)
  const filteredInventory = data.inventory.filter((i) => {
    if (selectedSiteFilter !== "all" && i.siteId !== selectedSiteFilter) {
      return false;
    }
    if (selectedWarehouseFilter !== "all") {
      const targetWh = (data.warehouses || []).find((w) => w.id === selectedWarehouseFilter);
      const matchesWhId = i.warehouseId === selectedWarehouseFilter;
      const matchesWhName = targetWh
        ? i.warehouseName === targetWh.name || i.siteName === targetWh.name
        : false;
      if (!matchesWhId && !matchesWhName) return false;
    }
    return true;
  });

  // Metrics
  const pendingApprovalsCount = data.approvalQueue.filter((a) => a.status === "pending").length;
  const totalSalesInr = data.sales.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalSalesBaseInr = data.sales.reduce((acc, s) => acc + s.amount, 0);
  const totalSalesGstInr = data.sales.reduce((acc, s) => acc + s.taxGst, 0);
  const totalPurchasesInr = data.purchases.reduce((acc, p) => acc + p.totalAmount, 0);
  const estimatedInputTaxGstInr = Math.round(totalPurchasesInr * (18 / 118));
  const netGstPayableInr = Math.max(0, totalSalesGstInr - estimatedInputTaxGstInr);
  const grossProfitInr = totalSalesInr - totalPurchasesInr;
  const totalLaborActive = data.staff.filter((s) => s.attendanceToday === "present").length;

  // Indian Accounting & Warehouse Metrics
  const totalInventoryValuationInr = data.inventory.reduce((acc, i) => acc + (i.currentStock * i.unitCost), 0);
  const totalDebtorsReceivablesInr = data.sales.filter((s) => s.paymentStatus !== "paid").reduce((acc, s) => acc + s.totalAmount, 0);
  const totalCreditorsPayablesInr = data.purchases.filter((p) => p.paymentStatus !== "paid").reduce((acc, p) => acc + p.totalAmount, 0);
  const totalTdsDeductedInr = (data.tdsRecords || []).reduce((acc, t) => acc + t.tdsAmount, 0);
  const cashAndBankBalanceInr = Math.max(1200000, 15000000 + totalSalesInr - totalPurchasesInr);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 antialiased">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold tracking-wide uppercase">Loading Dammerz CRM...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    const availableUsers = data.users && data.users.length > 0 ? data.users : [defaultOwnerAccount];
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 antialiased">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">DAMMERZ CRM</h1>
            <p className="text-xs text-slate-500">
              {authTab === "login"
                ? "Sign in with your Owner, Manager, Site Engineer, or Supervisor credentials."
                : "Register your business workspace & connect your Owner WhatsApp AI Agent."}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setLoginError("");
              }}
              className={`py-2 rounded-lg transition ${authTab === "login" ? "bg-white text-slate-950 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setLoginError("");
              }}
              className={`py-2 rounded-lg transition ${authTab === "register" ? "bg-white text-slate-950 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
            >
              Register Business
            </button>
          </div>

          {authTab === "register" ? (
            <form onSubmit={handleRegisterBusiness} className="space-y-3 text-xs">
              {loginError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Sharma Traders"
                    value={regForm.companyName}
                    onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Rajesh Sharma"
                    value={regForm.ownerName}
                    onChange={(e) => setRegForm({ ...regForm, ownerName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner Email / Login ID *</label>
                <input
                  required
                  type="email"
                  placeholder="rajesh@sharmatraders.in"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    required
                    type="password"
                    placeholder="Create password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    placeholder="+91 98XXXXXXXX"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRegForm({ ...regForm, businessSize: "small_local", accountType: "product_based" })}
                  className={`p-2.5 rounded-xl border text-left transition ${regForm.businessSize === "small_local" ? "bg-emerald-50 border-emerald-500 text-emerald-950" : "border-slate-200 text-slate-700"}`}
                >
                  <div className="font-bold">Shop / Local Store</div>
                  <div className="text-[10px] opacity-75">Simple POS, Stock &amp; Staff</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRegForm({ ...regForm, businessSize: "mid_enterprise", accountType: "service_based" })}
                  className={`p-2.5 rounded-xl border text-left transition ${regForm.businessSize === "mid_enterprise" ? "bg-blue-50 border-blue-500 text-blue-950" : "border-slate-200 text-slate-700"}`}
                >
                  <div className="font-bold">Contractors / Mid-Size</div>
                  <div className="text-[10px] opacity-75">Sites, Tenders &amp; Full Suite</div>
                </button>
              </div>
              <button
                type="submit"
                disabled={regLoading}
                className="w-full py-3 rounded-xl bg-[#075E54] text-white font-bold text-sm hover:bg-[#064e46] transition shadow-sm disabled:opacity-50"
              >
                {regLoading ? "Creating Workspace..." : "Register & Open WhatsApp Setup"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              {(loginError || authErrorParam) && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {loginError ||
                      (authErrorParam === "google_not_configured"
                        ? "Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env."
                        : authErrorParam === "google_unregistered"
                          ? `Google email (${authEmailParam || ""}) is not registered in Team Logins. Ask the Owner to add this email first.`
                          : authErrorParam === "account_disabled"
                            ? "This login has been disabled by the Owner."
                            : "Google sign-in failed. Please try again.")}
                  </span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Username / Email</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. owner@dammerz.in or supervisor@dammerz.in"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    required
                    type={showLoginPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition shadow-sm flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                <span>Sign In to Workspace</span>
              </button>

              <div className="relative py-1 flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                  Or
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <a
                href="/api/auth/google"
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition shadow-2xs flex items-center justify-center gap-2.5"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                <span>Continue with Google</span>
              </a>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Active Accounts (Click to Autofill)
            </p>
            <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-1">
              {availableUsers
                .filter((u) => u.status === "active")
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setLoginUsername(u.username);
                      setLoginPassword(u.password);
                      setLoginError("");
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition text-left"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{u.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{u.username}</div>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${u.role === "owner"
                        ? "bg-slate-900 text-white"
                        : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}
                    >
                      {u.role.replace("_", " ")}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBFC] text-slate-900 flex flex-col antialiased">
      {/* Payment Success Banner if routed from PayU */}
      {paymentSuccess && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>
              <b>PayU Payment Confirmed!</b> Your subscription ({tierParam || "Selected Plan"}) is now ACTIVE with GST Input credit.
            </span>
          </div>
        </div>
      )}

      {/* Global Motion Graphic Confirmation Overlay */}
      {motionConfirm && (
        <div
          onClick={() => setMotionConfirm(null)}
          className="fixed inset-0 z-50 bg-slate-950/25 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-slate-200 px-8 py-7 shadow-2xl max-w-sm w-full text-center space-y-3 animate-crm-pop-in">
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <span
                className={`absolute inset-0 rounded-full animate-crm-pulse-ring ${motionConfirm.type === "approved" || motionConfirm.type === "saved"
                  ? "bg-emerald-400/40"
                  : motionConfirm.type === "declined"
                    ? "bg-red-400/40"
                    : "bg-indigo-400/40"
                  }`}
              />
              <div
                className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg ${motionConfirm.type === "approved" || motionConfirm.type === "saved"
                  ? "bg-emerald-600 text-white"
                  : motionConfirm.type === "declined"
                    ? "bg-red-600 text-white"
                    : "bg-indigo-600 text-white"
                  }`}
              >
                {motionConfirm.type === "approved" || motionConfirm.type === "saved" ? (
                  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" className="animate-crm-draw-check" />
                  </svg>
                ) : motionConfirm.type === "declined" ? (
                  <X className="w-8 h-8" />
                ) : (
                  <Sparkles className="w-8 h-8 animate-pulse" />
                )}
              </div>
            </div>
            <div className="space-y-1">
              <p
                className={`text-[11px] font-extrabold tracking-widest uppercase ${motionConfirm.type === "approved" || motionConfirm.type === "saved"
                  ? "text-emerald-700"
                  : motionConfirm.type === "declined"
                    ? "text-red-700"
                    : "text-indigo-700"
                  }`}
              >
                {motionConfirm.title}
              </p>
              <p className="text-xs font-semibold text-slate-700">{motionConfirm.subtitle}</p>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 text-xs font-semibold flex items-center gap-2.5 animate-crm-fade-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Top Application Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/90 pt-[env(safe-area-inset-top)]">
        <div className="h-14 flex items-center justify-between px-3.5 sm:px-6 gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-9 h-9 rounded-xl border border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95 transition flex items-center justify-center shrink-0"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold tracking-tight text-slate-950 text-sm sm:text-base whitespace-nowrap block leading-tight">
                  DAMMERZ<span className="hidden xs:inline sm:inline"> CRM</span>
                </span>
                <span className="sm:hidden text-[10px] font-semibold text-slate-500 block leading-none truncate max-w-[130px]">
                  {data.businessProfile?.companyName || (data.businessProfile?.accountType === "product_based" ? "Retail & Stock" : "Service & Sites")}
                </span>
              </div>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200 whitespace-nowrap shrink-0">
              {data.businessProfile?.accountType === "product_based" ? (
                <>
                  <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Product-Based</span>
                </>
              ) : (
                <>
                  <HardHat className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Service-Based</span>
                </>
              )}
            </span>
            {userRole === "owner" && (
              <button
                onClick={() => {
                  setProfileDraft(data.businessProfile || defaultBusinessProfile);
                  setProfileConfirmPassword("");
                  setProfileConfirmError("");
                  setModalOpen("business_profile");
                }}
                className="hidden md:inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-200 hover:bg-blue-100 transition whitespace-nowrap max-w-[200px] truncate"
              >
                <span className="truncate">{data.businessProfile?.companyName || "Business Profile"}</span>
              </button>
            )}
          </div>

          {/* Global Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Site / Shop Selector — Adapted to Business Profile Type */}
            <div className="relative hidden sm:block">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/90 hover:border-slate-300 px-3 py-1.5 rounded-xl shadow-xs transition whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="text-xs text-slate-500 font-medium">
                  {data.businessProfile?.accountType === "product_based" ? "Shop:" : "Site:"}
                </span>
                <div className="relative flex items-center min-w-[140px]">
                  {data.businessProfile?.accountType === "product_based" ? (
                    <ModernSelect
                      value={selectedShopFilter}
                      onChange={(e) =>
                        setSelectedShopFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                      }
                      className="bg-transparent pr-1 text-xs font-bold text-slate-900 focus:outline-none"
                    >
                      <option value="all">All Shops ({(data.shops || []).length})</option>
                      {(data.shops || []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </ModernSelect>
                  ) : (
                    <ModernSelect
                      value={selectedSiteFilter}
                      onChange={(e) =>
                        setSelectedSiteFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                      }
                      className="bg-transparent pr-1 text-xs font-bold text-slate-900 focus:outline-none"
                    >
                      <option value="all">All Sites ({data.sites.length})</option>
                      {data.sites.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </ModernSelect>
                  )}
                </div>
              </div>
            </div>

            {/* Pending Approvals Alert Pill (hidden on xs mobile since Bottom Tab Bar has Approvals) */}
            <button
              onClick={() => setActiveView("approvals")}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Approvals</span>
              <span className="w-4 h-4 rounded-full bg-amber-600 text-white flex items-center justify-center text-[10px]">
                {pendingApprovalsCount}
              </span>
            </button>

            {/* Active Profile Indicator & Logout */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className={`w-7 h-7 rounded-full text-white flex items-center justify-center text-xs font-bold ${userRole === "owner" ? "bg-slate-900" : "bg-blue-600"
                }`}>
                {(currentUser?.name || "U").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-slate-900 leading-none">
                  {currentUser?.name || "User"}
                </p>
                <p className="text-[10px] text-slate-500 leading-none mt-0.5 capitalize">
                  {userRole.replace("_", " ")}
                </p>
              </div>
              <button
                onClick={() => setModalOpen("help_guide")}
                title="How to use Dammerz CRM"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-100 border border-slate-200 transition"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Guide</span>
              </button>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Quick Site / Shop Selector Strip */}
        <div className="sm:hidden px-3.5 py-2 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 bg-white border border-slate-200 rounded-xl px-2.5 py-1">
            <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-[11px] text-slate-500 font-semibold shrink-0">
              {data.businessProfile?.accountType === "product_based" ? "Shop:" : "Site:"}
            </span>
            {data.businessProfile?.accountType === "product_based" ? (
              <ModernSelect
                value={selectedShopFilter}
                onChange={(e) =>
                  setSelectedShopFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                className="bg-transparent text-[11px] font-bold text-slate-900 focus:outline-none w-full truncate"
              >
                <option value="all">All Shops ({(data.shops || []).length})</option>
                {(data.shops || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </ModernSelect>
            ) : (
              <ModernSelect
                value={selectedSiteFilter}
                onChange={(e) =>
                  setSelectedSiteFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                className="bg-transparent text-[11px] font-bold text-slate-900 focus:outline-none w-full truncate"
              >
                <option value="all">All Sites ({data.sites.length})</option>
                {data.sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </ModernSelect>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-1.5 rounded-xl bg-white text-slate-700 font-bold border border-slate-200 shrink-0">
            {data.businessProfile?.accountType === "product_based" ? (
              <>
                <Store className="w-3 h-3 text-emerald-600" />
                <span>Product</span>
              </>
            ) : (
              <>
                <HardHat className="w-3 h-3 text-blue-600" />
                <span>Service</span>
              </>
            )}
          </span>
        </div>
      </header>

      {/* Role Notice Banner for Non-Owner Logins */}
      {userRole !== "owner" && (
        <div className="bg-amber-500 text-white px-4 py-2 text-xs font-medium flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <Lock className="w-4 h-4 text-amber-100 shrink-0" />
            <span>
              <b>Restricted Staff Login:</b> Signed in as{" "}
              <b>
                {currentUser?.name} ({userRole.replace("_", " ").toUpperCase()})
              </b>
              . You can log site updates, DPRs, and inventory requests, but <b>Approvals</b> and <b>Creating Logins</b> are strictly restricted to the Owner only.
            </span>
          </div>
        </div>
      )}

      {/* Mobile App Slide-Up Sheet Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-50 md:hidden bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl max-h-[86dvh] overflow-y-auto px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 animate-crm-sheet-up"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />

            {/* Profile Card inside Drawer */}
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl text-white flex items-center justify-center text-xs font-extrabold shrink-0 ${userRole === "owner" ? "bg-slate-900" : "bg-blue-600"
                    }`}
                >
                  {(currentUser?.name || "U").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-950 truncate">
                    {currentUser?.name || "User"}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 truncate capitalize">
                    {userRole.replace("_", " ")} • {data.businessProfile?.companyName || "Dammerz CRM"}
                  </p>
                </div>
              </div>
              {userRole === "owner" && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileDraft(data.businessProfile || defaultBusinessProfile);
                    setProfileConfirmPassword("");
                    setProfileConfirmError("");
                    setModalOpen("business_profile");
                    setMobileMenuOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold shrink-0 active:scale-95 transition"
                >
                  Profile
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              {(
                [
                  ["overview", "Home Overview"],
                  data.businessProfile?.accountType === "product_based" ? ["shops", "Shops & POS"] : ["sites", "Projects & Sites"],
                  ["inventory", "Warehouse & Stock"],
                  ["sales", data.businessProfile?.accountType === "product_based" ? "Sales & Orders" : "Sales & Invoices"],
                  ["purchases", "Purchases & POs"],
                  ["staff", "Staff & Attendance"],
                  ["reports", "P&L Reports"],
                  ["vendors", "Suppliers & Vendors"],
                  ...(data.businessProfile?.accountType !== "product_based"
                    ? [["dpr", "Daily Progress (DPR)"], ["tenders", "Tenders & EMD"]]
                    : []),
                  ["approvals", `Approvals (${pendingApprovalsCount})`],
                  ["ai_chat", "AI Assistant Chat"],
                  ["whatsapp", "WhatsApp Control"],
                  ["ai_agents", "Autonomous Agents"],
                  ...(userRole === "owner" ? [["team_logins", "Team Logins"]] : []),
                ] as Array<[typeof activeView, string]>
              ).map(([viewKey, label]) => (
                <button
                  key={viewKey}
                  type="button"
                  onClick={() => {
                    setActiveView(viewKey);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3.5 py-3 rounded-2xl border text-left transition flex items-center justify-between gap-2 active:scale-[0.98] ${activeView === viewKey
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-slate-50/80 text-slate-800 border-slate-200/90 hover:bg-slate-100"
                    }`}
                >
                  <span className="truncate">{label}</span>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${activeView === viewKey ? "text-slate-300" : "text-slate-400"}`} />
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setModalOpen("help_guide");
                  setMobileMenuOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>User Guide</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex-1 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-60 bg-white border-r border-slate-200 shrink-0 hidden md:flex flex-col justify-between py-4">
          <div className="space-y-6 px-3">
            {/* Primary Section — Adapted to Business Account Type */}
            {data.businessProfile?.accountType === "product_based" ? (
              <>
                <div>
                  <p className="px-3 text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Retail, Shops &amp; Stock</span>
                  </p>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => setActiveView("overview")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "overview"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Overview Dashboard</span>
                    </button>
                    <button
                      onClick={() => setActiveView("shops")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "shops"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Store className="w-4 h-4 text-emerald-600" />
                      <span>Shops &amp; Retail POS</span>
                    </button>
                    <button
                      onClick={() => setActiveView("inventory")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "inventory"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Warehouse className="w-4 h-4 text-amber-500" />
                      <span>{isSimpleMode ? "Easy Stock Register" : "Warehouse & Stock Ledger"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("staff")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "staff"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>Store Staff &amp; Payroll</span>
                    </button>
                  </div>
                </div>

                <div>
                  <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Sales, Purchases &amp; Vendors
                  </p>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => setActiveView("sales")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "sales"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Receipt className="w-4 h-4" />
                      <span>{isSimpleMode ? "Bikri, Orders & Udhar" : "Sales, Orders & Invoices"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("purchases")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "purchases"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Purchases &amp; Restock POs</span>
                    </button>
                    <button
                      onClick={() => setActiveView("vendors")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "vendors"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>Suppliers &amp; Distributors</span>
                    </button>
                    <button
                      onClick={() => setActiveView("reports")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "reports"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>Reports &amp; P&amp;L Statement</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="px-3 text-[11px] font-bold text-blue-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <HardHat className="w-3.5 h-3.5 text-blue-600" />
                    <span>Service &amp; Project Ops</span>
                  </p>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => setActiveView("overview")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "overview"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Overview Dashboard</span>
                    </button>
                    <button
                      onClick={() => setActiveView("sites")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "sites"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <HardHat className="w-4 h-4" />
                      <span>Projects &amp; Sites</span>
                    </button>
                    <button
                      onClick={() => setActiveView("staff")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "staff"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>Staff &amp; Labor Attendance</span>
                    </button>
                    <button
                      onClick={() => setActiveView("dpr")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "dpr"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>Daily Progress (DPR)</span>
                    </button>
                    <button
                      onClick={() => setActiveView("inventory")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "inventory"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Warehouse className="w-4 h-4 text-amber-500" />
                      <span>{isSimpleMode ? "Easy Stock Register" : "Site Material & Stock"}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Project Billing &amp; Tenders
                  </p>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => setActiveView("sales")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "sales"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Receipt className="w-4 h-4" />
                      <span>Client Billing &amp; Invoices</span>
                    </button>
                    <button
                      onClick={() => setActiveView("purchases")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "purchases"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Subcontractor &amp; Material POs</span>
                    </button>
                    <button
                      onClick={() => setActiveView("tenders")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "tenders"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>Tenders &amp; EMD Bids</span>
                    </button>
                    <button
                      onClick={() => setActiveView("vendors")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "vendors"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>Vendors &amp; Subcontractors</span>
                    </button>
                    <button
                      onClick={() => setActiveView("reports")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "reports"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>Reports &amp; P&amp;L Statement</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* AI Core & Automation */}
            <div>
              <p className="px-3 text-[11px] font-bold text-indigo-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                AI Automation
              </p>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveView("approvals")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "approvals"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    <span>Owner Approval Queue</span>
                  </div>
                  {pendingApprovalsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500 text-white font-bold">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveView("ai_chat")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "ai_chat"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                >
                  <Bot className="w-4 h-4 text-blue-600" />
                  <span>Site Staff AI Chatbot</span>
                </button>
                <button
                  onClick={() => setActiveView("whatsapp")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "whatsapp"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                >
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>WhatsApp Console</span>
                </button>
                {!isSimpleMode && (
                  <button
                    onClick={() => setActiveView("ai_agents")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "ai_agents"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100"
                      }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>AI Multi-Agent Workspace</span>
                  </button>
                )}
                {userRole === "owner" && (
                  <button
                    onClick={() => setActiveView("team_logins")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "team_logins"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                      }`}
                  >
                    <UserPlus className="w-4 h-4 text-blue-600" />
                    <span>Team Logins & Access</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick PayU Plan Badge */}
          <div className="px-4 pt-4 border-t border-slate-100">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                <span>Enterprise Plan</span>
                <span className="text-emerald-700 font-semibold">Active</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">₹9,999/mo • All AI Agents Unlocked</p>
              <Link href="/checkout" className="text-[11px] text-blue-600 hover:underline font-medium block mt-1">
                Manage PayU Billing →
              </Link>
            </div>
          </div>
        </aside>

        {/* Dynamic Content Panel */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div key={activeView} className="animate-crm-fade-up">
            {/* 1. OVERVIEW DASHBOARD */}
            {activeView === "overview" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                      {data.businessProfile?.accountType === "product_based"
                        ? "Retail & Warehouse Command Center"
                        : "Service & Project Command Center"}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      {data.businessProfile?.accountType === "product_based"
                        ? "Real-time POS retail sales, warehouse stock valuation, supplier POs, and GST billing."
                        : "Real-time status across active client sites, labor attendance, DPRs, and project billing."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible">
                    <button
                      onClick={() => setActiveView("reports")}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 active:scale-95 transition whitespace-nowrap"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>View P&amp;L Report</span>
                    </button>
                    {data.businessProfile?.accountType === "product_based" ? (
                      <>
                        <button
                          onClick={() => setModalOpen("customer_order")}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 active:scale-95 transition whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>New Order</span>
                        </button>
                        <button
                          onClick={() => setModalOpen("pos_bill")}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-95 transition whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New POS Bill</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setModalOpen("site")}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-95 transition whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Site</span>
                      </button>
                    )}
                    <button
                      onClick={() => setModalOpen("sale")}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm hover:bg-emerald-700 active:scale-95 transition whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Sale</span>
                    </button>
                  </div>
                </div>

                {/* Metrics Row — Adapted to Service-Based vs Product-Based & Small Local Easy Mode */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div
                    onClick={() => setActiveView("sales")}
                    className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-300 active:scale-[0.98] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                        {isSimpleMode
                          ? "Bikri & Orders (Sales)"
                          : data.businessProfile?.accountType === "product_based"
                            ? "Sales, Orders & POS"
                            : "Project Billing (Sales)"}
                      </span>
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                        <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                      </div>
                    </div>
                    <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 mt-2 sm:mt-2.5 truncate">
                      ₹{(data.businessProfile?.accountType === "product_based" ? totalSalesInr + (data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0) : totalSalesInr).toLocaleString("en-IN")}
                    </p>
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-emerald-700 font-semibold mt-2 pt-2 border-t border-slate-100 gap-1">
                      <span className="truncate">
                        {isSimpleMode
                          ? `${(data.customerOrders || []).length} Orders • ${data.sales.length + (data.shopSales || []).length} Bills`
                          : data.businessProfile?.accountType === "product_based"
                            ? `${(data.customerOrders || []).length} Orders • ${data.sales.length} Inv • ${(data.shopSales || []).length} POS`
                            : `${data.sales.length} Client GST Invoices`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition shrink-0" />
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveView(isSimpleMode || data.businessProfile?.accountType === "product_based" ? "inventory" : "purchases")}
                    className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-blue-300 active:scale-[0.98] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                        {isSimpleMode
                          ? "Stock Worth (Maal)"
                          : data.businessProfile?.accountType === "product_based"
                            ? "Warehouse Stock Value"
                            : "Subcontractor & POs"}
                      </span>
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                        <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
                      </div>
                    </div>
                    <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 mt-2 sm:mt-2.5 truncate">
                      ₹{(isSimpleMode || data.businessProfile?.accountType === "product_based" ? totalInventoryValuationInr : totalPurchasesInr).toLocaleString("en-IN")}
                    </p>
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-blue-700 font-semibold mt-2 pt-2 border-t border-slate-100 gap-1">
                      <span className="truncate">
                        {isSimpleMode
                          ? `${data.inventory.length} Items • ${data.inventory.filter((i) => i.currentStock <= i.minThreshold).length} Low`
                          : data.businessProfile?.accountType === "product_based"
                            ? `${data.inventory.length} SKUs in Warehouses`
                            : `${data.purchases.length} Purchase Orders`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition shrink-0" />
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveView(isSimpleMode ? "sales" : data.businessProfile?.accountType === "product_based" ? "purchases" : "reports")}
                    className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 active:scale-[0.98] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                        {isSimpleMode
                          ? "Lena Hai (Udhar)"
                          : data.businessProfile?.accountType === "product_based"
                            ? "Restock Purchases (POs)"
                            : "Net Project Margin"}
                      </span>
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                        {grossProfitInr >= 0 ? (
                          <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600" />
                        )}
                      </div>
                    </div>
                    <p className={`text-lg sm:text-2xl font-extrabold tracking-tight mt-2 sm:mt-2.5 truncate ${isSimpleMode ? "text-amber-700" : data.businessProfile?.accountType === "product_based" ? "text-slate-950" : grossProfitInr >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                      ₹{(isSimpleMode ? totalDebtorsReceivablesInr : data.businessProfile?.accountType === "product_based" ? totalPurchasesInr : grossProfitInr).toLocaleString("en-IN")}
                    </p>
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-600 font-semibold mt-2 pt-2 border-t border-slate-100 gap-1">
                      <span className="truncate">
                        {isSimpleMode
                          ? `Dena Hai: ₹${totalCreditorsPayablesInr.toLocaleString("en-IN")}`
                          : data.businessProfile?.accountType === "product_based"
                            ? `${data.purchases.length} Supplier POs`
                            : "Detailed P&L Statement"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition shrink-0" />
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveView("approvals")}
                    className="bg-gradient-to-br from-amber-50/70 to-white p-3.5 sm:p-5 rounded-2xl border border-amber-200/90 shadow-xs cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-amber-300 active:scale-[0.98] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-amber-900 truncate">Pending Approvals</span>
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700" />
                      </div>
                    </div>
                    <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-amber-950 mt-2 sm:mt-2.5 truncate">{pendingApprovalsCount} Queued</p>
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-amber-800 font-bold mt-2 pt-2 border-t border-amber-200/50 gap-1">
                      <span className="truncate">Review &amp; Confirm</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 group-hover:opacity-100 transition shrink-0" />
                    </div>
                  </div>
                </div>

                {/* Priority Split: Pending Owner Confirmation & WhatsApp Two-Way Sync */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Pending Approvals Widget */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                            <ShieldAlert className="w-4 h-4 text-amber-600" />
                          </div>
                          <span>Pending Owner Confirmation</span>
                        </h3>
                        <button
                          onClick={() => setActiveView("approvals")}
                          className="text-xs text-slate-700 hover:text-slate-950 font-semibold inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition"
                        >
                          <span>Open Queue</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {data.approvalQueue.filter((q) => q.status === "pending").length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-500 bg-slate-50/80 rounded-xl border border-dashed border-slate-200">
                          <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                          No pending updates. All team logs have been reviewed.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {data.approvalQueue
                            .filter((q) => q.status === "pending")
                            .slice(0, 3)
                            .map((item) => (
                              <div
                                key={item.id}
                                onClick={() => setActiveView("approvals")}
                                className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-amber-300 hover:shadow-xs cursor-pointer transition space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                                    {item.entityType.replace("_", " ")}
                                  </span>
                                  <span className="text-[11px] font-mono font-semibold text-slate-500">
                                    REQ #{item.id}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-slate-900 leading-snug">
                                  {item.summary}
                                </p>
                                <div className="flex items-center justify-between gap-3 pt-1">
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {item.submitterName} • {item.siteName}
                                  </p>
                                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                    {userRole === "owner" ? (
                                      <>
                                        <button
                                          onClick={() => openEditApprovalModal(item)}
                                          title="Edit before approving"
                                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          onClick={() => handleApprovalAction(item.id, "approve")}
                                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-2xs transition"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={() => handleApprovalAction(item.id, "reject")}
                                          className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition"
                                        >
                                          Decline
                                        </button>
                                      </>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-semibold border border-slate-200">
                                        <Lock className="w-3 h-3" />
                                        Owner Only
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* WhatsApp Status Widget */}
                  <div
                    onClick={() => setActiveView("whatsapp")}
                    className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs cursor-pointer hover:border-emerald-300 hover:shadow-md transition flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                            <Smartphone className="w-4 h-4 text-emerald-600" />
                          </div>
                          <span>WhatsApp Two-Way Sync</span>
                        </h3>
                        <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 group-hover:bg-emerald-100 transition">
                          <span>Open Console</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pb-2 border-b border-slate-200/70">
                          <span className="font-semibold text-slate-700">
                            Owner: {data.businessProfile?.phone || "+91 98112 34567"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Connected
                          </span>
                        </div>
                        {whatsappLogs.slice(-2).map((log, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded-xl border text-xs ${log.isOwner
                              ? "bg-white border-slate-200 text-slate-800"
                              : "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                              }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                              <span>{log.isOwner ? "Owner Command" : "Dammerz AI Bot"}</span>
                              <span>{log.time}</span>
                            </div>
                            <p className="line-clamp-2 leading-relaxed font-medium">{log.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Agentic AI Autopilot (Perceive -> Reason -> Act with HITL) */}
                <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 rounded-2xl border border-slate-800 p-6 text-white shadow-lg">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>
                          Agentic AI Autopilot • {data.businessProfile?.accountType === "product_based" ? "Retail & Inventory Mode" : "Project & Site Ops Mode"}
                        </span>
                      </div>
                      <h2 className="text-lg font-extrabold tracking-tight">
                        Proactive CRM Operations Agent (Perceive → Reason → Act)
                      </h2>
                      <p className="text-xs text-slate-300">
                        Autonomously scans {data.businessProfile?.accountType === "product_based" ? "low-stock SKUs, POS velocity & unpaid invoices" : "site budget burn, material stockouts & pending DPRs"} and stages ready-to-execute actions for Owner approval.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      <input
                        type="text"
                        value={agenticGoal}
                        onChange={(e) => setAgenticGoal(e.target.value)}
                        placeholder={
                          data.businessProfile?.accountType === "product_based"
                            ? "Optional goal: e.g. Prevent stockouts..."
                            : "Optional goal: e.g. Protect site margin..."
                        }
                        className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 sm:w-60"
                      />
                      <button
                        type="button"
                        onClick={handleRunAgenticCopilot}
                        disabled={isAgenticLoading}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-sm transition disabled:opacity-60 whitespace-nowrap"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isAgenticLoading ? "animate-spin" : ""}`} />
                        <span>{isAgenticLoading ? "Analyzing CRM..." : "Run Agentic Scan"}</span>
                      </button>
                    </div>
                  </div>

                  {agenticPlan && (
                    <div className="mt-5 pt-5 border-t border-white/10 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
                        <p className="text-xs text-slate-200 leading-relaxed">
                          <span className="font-bold text-white">AI Executive Diagnosis: </span>
                          {agenticPlan.executiveDiagnosis}
                        </p>
                        <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-extrabold">
                          <span>Health Score:</span>
                          <span>{agenticPlan.healthScore}/100</span>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        {agenticPlan.proactiveActions.map((act) => (
                          <div
                            key={act.id}
                            className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3 hover:bg-white/10 transition"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${act.urgency === "critical"
                                    ? "bg-red-500/20 text-red-200 border border-red-400/30"
                                    : act.urgency === "high"
                                      ? "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                                      : "bg-blue-500/20 text-blue-200 border border-blue-400/30"
                                    }`}
                                >
                                  {act.urgency} priority
                                </span>
                                <span className="text-[11px] font-mono text-emerald-300 font-bold">
                                  ₹{Number(act.estimatedImpactInr || 0).toLocaleString("en-IN")}
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-white leading-snug">{act.title}</h4>
                              <p className="text-[11px] text-slate-300 leading-relaxed">{act.reasoning}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStageAgenticAction(act)}
                              className="w-full py-2 rounded-lg bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold transition shadow-xs"
                            >
                              Stage for Owner Approval →
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Operations Grid — Shops/Warehouses (Product-Based) vs Sites (Service-Based) */}
                {data.businessProfile?.accountType === "product_based" ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <Store className="w-4 h-4 text-emerald-600" />
                        <span>Active Retail Shops &amp; Counters</span>
                      </h2>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setModalOpen("pos_bill")}
                          className="text-xs text-emerald-600 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New POS Bill</span>
                        </button>
                        <button
                          onClick={() => setModalOpen("shop")}
                          className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Shop / Depot</span>
                        </button>
                        <button
                          onClick={() => setModalOpen("warehouse")}
                          className="text-xs text-amber-700 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Warehouse</span>
                        </button>
                      </div>
                    </div>

                    {(data.shops || []).length === 0 ? (
                      <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                        <Store className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                        <p className="text-sm font-bold text-slate-800">No Retail Shops or Depots Added Yet</p>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Register your retail counter, hardware store, or material depot to start POS billing and stock tracking.
                        </p>
                        <button
                          onClick={() => setModalOpen("shop")}
                          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
                        >
                          + Register Retail Shop
                        </button>
                      </div>
                    ) : (
                      <div className="grid md:grid-cols-3 gap-4">
                        {(data.shops || []).map((shop) => {
                          const shopSalesSum = (data.shopSales || [])
                            .filter((b) => b.shopId === shop.id)
                            .reduce((acc, b) => acc + b.totalAmount, 0);
                          return (
                            <div
                              key={shop.id}
                              onClick={() => {
                                setSelectedShopFilter(shop.id);
                                setActiveView("shops");
                              }}
                              className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 cursor-pointer hover:border-emerald-300 hover:shadow-md transition"
                            >
                              <div className="flex items-start justify-between">
                                <div>
                                  <span className="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                                    {shop.code}
                                  </span>
                                  <h3 className="font-bold text-slate-900 text-sm mt-2">{shop.name}</h3>
                                  <p className="text-xs text-slate-500">{shop.location}, {shop.city}</p>
                                </div>
                              </div>
                              <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                                <span>POS Today: <b className="text-emerald-700">₹{shopSalesSum.toLocaleString("en-IN")}</b></span>
                                <span>Lead: <b>{shop.managerName}</b></span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Active Projects Status</h2>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setModalOpen("warehouse")}
                          className="text-xs text-amber-700 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Warehouse</span>
                        </button>
                        <button
                          onClick={() => setModalOpen("site")}
                          className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Project</span>
                        </button>
                      </div>
                    </div>

                    {data.sites.length === 0 ? (
                      <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                        <HardHat className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm font-bold text-slate-800">No Projects Added Yet</p>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Get started by adding your first construction site or commercial project.
                        </p>
                        <button
                          onClick={() => setModalOpen("site")}
                          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
                        >
                          + Add New Site
                        </button>
                      </div>
                    ) : (
                      <div className="grid md:grid-cols-3 gap-4">
                        {data.sites.map((site) => (
                          <div
                            key={site.id}
                            onClick={() => {
                              setSelectedSiteFilter(site.id);
                              setActiveView("sites");
                            }}
                            className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 cursor-pointer hover:border-blue-300 hover:shadow-md transition"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-[10px] font-bold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                                  {site.code}
                                </span>
                                <h3 className="font-bold text-slate-900 text-sm mt-2">{site.name}</h3>
                                <p className="text-xs text-slate-500">{site.city}, {site.state}</p>
                              </div>
                            </div>

                            <div className="mt-4">
                              <div className="flex justify-between text-xs text-slate-600 mb-1">
                                <span>Work Completed</span>
                                <span className="font-bold">{site.progressPercent}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-slate-900 rounded-full"
                                  style={{ width: `${site.progressPercent}%` }}
                                />
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                              <span>Budget: <b>₹{(site.budget / 100000).toFixed(1)}L</b></span>
                              <span>Manager: <b>{site.managerName}</b></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ============================================================== */}
                {/* EXECUTIVE VISUAL ANALYTICS & MATERIAL RADAR */}
                {/* ============================================================== */}
                <div className="grid lg:grid-cols-3 gap-6">
                  {/* 1. Cashflow Ledger Visual Chart */}
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-emerald-600" />
                          Cashflow & Financial Realization
                        </h3>
                        <p className="text-xs text-slate-500">Sales Invoiced vs Material Purchases Outflow</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-emerald-600" />
                          <span className="text-slate-600 font-medium">Billed Sales</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-slate-800" />
                          <span className="text-slate-600 font-medium">Vendor Outflow</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      {data.businessProfile?.accountType === "product_based" ? (
                        (data.shopSales || []).length === 0 && data.sales.length === 0 ? (
                          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                            Record POS counter bills or GST sales to see retail cashflow &amp; turnover breakdown.
                          </div>
                        ) : (
                          (data.shops || []).slice(0, 4).map((shop) => {
                            const posSales = (data.shopSales || [])
                              .filter((b) => b.shopId === shop.id)
                              .reduce((acc, b) => acc + b.totalAmount, 0);
                            const maxVal = Math.max(posSales, shop.monthlyTurnoverInr || 100000, 1);
                            return (
                              <div key={shop.id} className="space-y-1.5">
                                <div className="flex justify-between text-xs font-semibold text-slate-800">
                                  <span>{shop.name} ({shop.code})</span>
                                  <span className="font-mono text-emerald-700">₹{posSales.toLocaleString("en-IN")} POS</span>
                                </div>
                                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-600 rounded-full"
                                    style={{ width: `${Math.min(100, Math.max(8, (posSales / maxVal) * 100))}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })
                        )
                      ) : data.sites.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                          Add project sites to generate comparative cashflow charts.
                        </div>
                      ) : (
                        data.sites.slice(0, 4).map((site) => {
                          const siteSales = data.sales.filter((s) => s.siteId === site.id).reduce((acc, cur) => acc + cur.totalAmount, 0);
                          const sitePurchases = data.purchases.filter((p) => p.siteId === site.id).reduce((acc, cur) => acc + cur.totalAmount, 0);
                          const maxVal = Math.max(siteSales, sitePurchases, site.budget * 0.4, 100000);
                          const salesPct = Math.min(100, Math.round((siteSales / maxVal) * 100));
                          const purchasePct = Math.min(100, Math.round((sitePurchases / maxVal) * 100));

                          return (
                            <div key={site.id} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                                <span>{site.name} ({site.code})</span>
                                <span className="text-[11px] text-slate-500 font-mono">
                                  Invoiced: ₹{(siteSales / 100000).toFixed(1)}L | Spent: ₹{(sitePurchases / 100000).toFixed(1)}L
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                  <div
                                    className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(5, salesPct)}%` }}
                                    title={`Sales: ₹${siteSales.toLocaleString("en-IN")}`}
                                  />
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                  <div
                                    className="bg-slate-800 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(5, purchasePct)}%` }}
                                    title={`Purchases: ₹${sitePurchases.toLocaleString("en-IN")}`}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* 2. Critical Material Health Radar */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Package className="w-4 h-4 text-amber-500" />
                          Critical Material Stock
                        </h3>
                        <button
                          onClick={() => setActiveView("inventory")}
                          className="text-xs text-slate-700 hover:text-slate-950 font-semibold inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition"
                        >
                          <span>View All</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {data.inventory.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                          No materials in stock ledger yet.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {data.inventory.slice(0, 4).map((item) => {
                            const isLow = item.currentStock <= item.minThreshold;
                            const pct = Math.min(100, Math.round((item.currentStock / (item.minThreshold * 2.5)) * 100));
                            return (
                              <div
                                key={item.id}
                                onClick={() => setActiveView("inventory")}
                                className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-slate-300 hover:shadow-xs cursor-pointer transition text-xs"
                              >
                                <div className="flex items-center justify-between font-semibold text-slate-900">
                                  <span>{item.name}</span>
                                  <span className={`font-mono text-[11px] ${isLow ? "text-amber-700 font-bold" : "text-emerald-700"}`}>
                                    {item.currentStock} {item.unit}
                                  </span>
                                </div>
                                <div className="mt-1.5 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${isLow ? "bg-amber-500" : "bg-emerald-500"}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Labor Run Rate Quick Badge */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Active Labor Today:</span>
                      <span className="font-bold text-slate-900 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-600" />
                        {totalLaborActive} Workers On-Site
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SITES & PROJECTS */}
            {activeView === "sites" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Projects & Construction Sites</h1>
                    <p className="text-xs text-slate-500 mt-1">Manage sites, budgets, assigned engineers and completion milestones.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setModalOpen("warehouse")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition"
                    >
                      <Warehouse className="w-3.5 h-3.5" />
                      <span>+ Add Warehouse</span>
                    </button>
                    <button
                      onClick={() => setModalOpen("site")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Site</span>
                    </button>
                  </div>
                </div>

                {data.sites.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <HardHat className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No Construction Sites Created</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Create your first site to track inventory, staff attendance, sales, and daily progress.
                    </p>
                    <button
                      onClick={() => setModalOpen("site")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Create New Site
                    </button>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-6">
                    {data.sites.map((site) => (
                      <div key={site.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                              {site.code}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 capitalize">
                              {site.status.replace("_", " ")}
                            </span>
                          </div>
                          <h3 className="font-bold text-slate-950 text-lg mt-3">{site.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">{site.clientName}</p>
                          <p className="text-xs text-slate-600 mt-2 font-medium flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{site.location}, {site.city}</span>
                          </p>

                          <div className="mt-6 space-y-3 pt-4 border-t border-slate-100 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Contract Budget:</span>
                              <span className="font-bold text-slate-900">₹{site.budget.toLocaleString("en-IN")}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Project Manager:</span>
                              <span className="font-semibold text-slate-800">{site.managerName}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100">
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>Milestone Progress</span>
                            <span>{site.progressPercent}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full bg-slate-900 rounded-full" style={{ width: `${site.progressPercent}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3A. SHOPS & RETAIL SHOWROOMS MODULE */}
            {activeView === "shops" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-2">
                      <Store className="w-3.5 h-3.5 text-emerald-600" />
                      Commercial Retail & Material Counters
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Shops & Counter POS Billing</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage building material depots, sanitaryware showrooms, hardware counters, and instant walk-in POS billing.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setModalOpen("pos_bill")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm hover:bg-emerald-700 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ New POS Counter Sale</span>
                    </button>
                    <button
                      onClick={() => setModalOpen("warehouse")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition"
                    >
                      <Warehouse className="w-3.5 h-3.5" />
                      <span>+ Add Warehouse</span>
                    </button>
                    <button
                      onClick={() => setModalOpen("shop")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Retail Shop</span>
                    </button>
                  </div>
                </div>

                {/* Shop Metric Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Active Retail Outlets</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">{data.shops?.length || 0} Showrooms</p>
                    <p className="text-[11px] text-slate-500 mt-1">Material Depots & Counters</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Today&apos;s Counter Billed</span>
                    <p className="text-2xl font-bold text-emerald-700 mt-1">
                      ₹{(data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">{data.shopSales?.length || 0} Receipts Issued</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Monthly Retail Turnover</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">
                      ₹{(((data.shops || []).reduce((acc, s) => acc + (s.monthlyTurnoverInr || 0), 0)) / 100000).toFixed(1)}L
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Cumulative Target</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm">
                    <span className="text-xs font-semibold text-blue-900">Payment Modes</span>
                    <p className="text-sm font-bold text-blue-950 mt-1">UPI (QR) • Cash • Card</p>
                    <p className="text-[11px] text-blue-700 mt-1">Instant GST Receipt Ready</p>
                  </div>
                </div>

                {/* Shops Cards Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                  {(data.shops || []).map((shp) => (
                    <div key={shp.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-700 px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                            {shp.code}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 capitalize">
                            {shp.status}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-950 text-base mt-3">{shp.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{shp.location}, {shp.city}</span>
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                          <p>Manager: <b>{shp.managerName}</b></p>
                          <p>Phone: <b>{shp.phone}</b></p>
                          <p>Est. Monthly Turnover: <b>₹{(shp.monthlyTurnoverInr / 100000).toFixed(1)} Lakhs</b></p>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button
                          onClick={() => {
                            setPosForm((prev) => ({ ...prev, shopId: String(shp.id) }));
                            setModalOpen("pos_bill");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                        >
                          + Create Counter Bill
                        </button>
                        <span className="text-xs text-slate-400">POS Terminal Live</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Today's Counter Sales Register */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <h3 className="font-bold text-slate-900 text-sm">Today&apos;s Retail Counter Sales & POS Receipts</h3>
                    <span className="text-xs text-slate-500">{data.shopSales?.length || 0} Bills Logged</span>
                  </div>
                  {(!data.shopSales || data.shopSales.length === 0) ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No POS bills generated yet. Click &quot;+ New POS Counter Sale&quot; to issue a bill.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                        <tr>
                          <th className="px-5 py-3.5">Bill #</th>
                          <th className="px-5 py-3.5">Shop / Counter</th>
                          <th className="px-5 py-3.5">Customer Name</th>
                          <th className="px-5 py-3.5">Items Summary</th>
                          <th className="px-5 py-3.5">Payment</th>
                          <th className="px-5 py-3.5">Total Amount</th>
                          <th className="px-5 py-3.5 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {data.shopSales.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/70 transition">
                            <td className="px-5 py-4 font-mono font-bold text-slate-900">{s.billNumber}</td>
                            <td className="px-5 py-4 font-semibold text-slate-900">{s.shopName}</td>
                            <td className="px-5 py-4">{s.customerName} ({s.customerPhone})</td>
                            <td className="px-5 py-4 text-slate-600">{s.itemsSummary}</td>
                            <td className="px-5 py-4">
                              <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-slate-100 text-slate-800">
                                {s.paymentMode}
                              </span>
                            </td>
                            <td className="px-5 py-4 font-extrabold text-emerald-700">
                              ₹{s.totalAmount.toLocaleString("en-IN")}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                onClick={() => setSelectedShopBillForPrint(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                              >
                                <Printer className="w-3 h-3" />
                                <span>View Slip</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* 3B. WAREHOUSE & MULTI-LOCATION INVENTORY SUITE (WITH EASY MODE FOR SMALL LOCAL SHOPS) */}
            {activeView === "inventory" && isSimpleMode && !showAdvancedInventory && (() => {
              const easyItems = filteredInventory.filter((item) => {
                const q = inventorySearch.trim().toLowerCase();
                const matchesSearch = !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
                const isLow = item.currentStock <= item.minThreshold || item.status !== "healthy";
                return matchesSearch && (!inventoryLowOnly || isLow);
              });
              const lowCount = filteredInventory.filter((i) => i.currentStock <= i.minThreshold || i.status !== "healthy").length;

              return (
                <div className="space-y-5 max-w-6xl mx-auto">
                  {/* Easy Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200 mb-1.5">
                        <Package className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Easy Mode • Shop &amp; Godown Stock</span>
                      </div>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">Easy Stock Register</h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Add items once, tap <b>+ / -</b> anytime goods come in or sell, and see low-stock alerts automatically.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {lowCount > 0 && (
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `📦 *Low Stock Reorder List (${data.businessProfile?.companyName || "Shop"})*\n` +
                            filteredInventory
                              .filter((i) => i.currentStock <= i.minThreshold)
                              .map((i) => `• ${i.name}: ${i.currentStock} ${i.unit} left (Min: ${i.minThreshold})`)
                              .join("\n")
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 transition"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Share Low Stock ({lowCount})</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAdvancedInventory(true)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition"
                      >
                        Full Warehouse View
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalOpen("warehouse")}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 active:scale-95 transition"
                      >
                        <Warehouse className="w-3.5 h-3.5" />
                        <span>+ Add Godown</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalOpen("inventory")}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 active:scale-95 transition"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Item</span>
                      </button>
                    </div>
                  </div>

                  {/* 3 Plain-Language Summary Cards */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                    <div
                      onClick={() => setInventoryLowOnly(false)}
                      className={`bg-white p-3.5 sm:p-5 rounded-2xl border shadow-xs cursor-pointer transition ${!inventoryLowOnly ? "border-slate-900 ring-1 ring-slate-900/10" : "border-slate-200"
                        }`}
                    >
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500">Total Items</span>
                      <p className="text-lg sm:text-2xl font-extrabold text-slate-950 mt-1">{filteredInventory.length}</p>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block">All items in your shop</p>
                    </div>

                    <div
                      onClick={() => setInventoryLowOnly(!inventoryLowOnly)}
                      className={`p-3.5 sm:p-5 rounded-2xl border shadow-xs cursor-pointer transition ${inventoryLowOnly
                        ? "bg-amber-50 border-amber-500 ring-1 ring-amber-400"
                        : lowCount > 0
                          ? "bg-amber-50/60 border-amber-200"
                          : "bg-white border-slate-200"
                        }`}
                    >
                      <span className="text-[11px] sm:text-xs font-semibold text-amber-900">Low Stock Alert</span>
                      <p className={`text-lg sm:text-2xl font-extrabold mt-1 ${lowCount > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                        {lowCount}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-amber-800 mt-0.5 hidden sm:block">
                        {inventoryLowOnly ? "Showing low stock only" : "Tap to filter low stock"}
                      </p>
                    </div>

                    <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-500">Stock Value</span>
                      <p className="text-lg sm:text-2xl font-extrabold text-slate-950 mt-1 truncate">
                        ₹{filteredInventory.reduce((acc, i) => acc + i.currentStock * i.unitCost, 0).toLocaleString("en-IN")}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                        {selectedWarehouseFilter === "all" ? "Total goods worth" : "In selected godown"}
                      </p>
                    </div>
                  </div>

                  {/* Quick Hinglish / Voice Stock Entry Bar */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const raw = easyQuickStockCmd.trim();
                      if (!raw) return;
                      const match = raw.match(/([+-]?\d+)\s*(?:bags?|pcs?|pieces?|kg|tons?|boxes?|buckets?|units?)?\s+(.+)/i);
                      if (match) {
                        const rawNum = Number(match[1]);
                        const isOut = /\b(sold|bik|bika|out|minus|nikala|kam)\b/i.test(raw);
                        const qtyDelta = rawNum < 0 ? rawNum : isOut ? -Math.abs(rawNum) : Math.abs(rawNum);
                        const itemQuery = match[2]
                          .replace(/\b(aaya|receive|received|added|sold|bik|bika|out|stock|mein|me|from|ka)\b/gi, "")
                          .trim()
                          .toLowerCase();
                        const matched = filteredInventory.find((i) =>
                          i.name.toLowerCase().includes(itemQuery) || itemQuery.includes(i.name.toLowerCase().split(" ")[0])
                        );
                        if (matched) {
                          handleQuickAdjustStock(matched.id, qtyDelta);
                          setEasyQuickStockCmd("");
                          return;
                        }
                      }
                      setChatInput(raw);
                      setActiveView("ai_chat");
                      setEasyQuickStockCmd("");
                    }}
                    className="bg-gradient-to-r from-emerald-50 to-slate-50 rounded-2xl border border-emerald-200/80 p-3 flex items-center gap-2 text-xs shadow-xs"
                  >
                    <Mic className="w-4 h-4 text-emerald-700 shrink-0" />
                    <input
                      type="text"
                      value={easyQuickStockCmd}
                      onChange={(e) => setEasyQuickStockCmd(e.target.value)}
                      placeholder="Fast Stock Update: type e.g. '50 bags UltraTech' or '10 Cement sold'..."
                      className="flex-1 min-w-0 bg-white px-3.5 py-2 rounded-xl border border-emerald-200/90 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white font-bold hover:bg-emerald-800 active:scale-95 transition shrink-0"
                    >
                      Update
                    </button>
                  </form>

                  {/* Godown / Warehouse Quick Filter Pills */}
                  {((data.warehouses || []).length > 0 || selectedWarehouseFilter !== "all") && (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 text-xs">
                      <span className="text-[11px] font-bold text-slate-500 shrink-0 flex items-center gap-1">
                        <Warehouse className="w-3.5 h-3.5 text-amber-600" />
                        <span>Godown:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedWarehouseFilter("all")}
                        className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap shrink-0 transition ${selectedWarehouseFilter === "all"
                          ? "bg-slate-900 text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                      >
                        All Godowns
                      </button>
                      {(data.warehouses || []).map((wh) => (
                        <button
                          key={wh.id}
                          type="button"
                          onClick={() => setSelectedWarehouseFilter(selectedWarehouseFilter === wh.id ? "all" : wh.id)}
                          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap shrink-0 transition ${selectedWarehouseFilter === wh.id
                            ? "bg-amber-600 text-white shadow-xs"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-amber-300"
                            }`}
                        >
                          {wh.name} ({wh.code})
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setModalOpen("warehouse")}
                        className="px-3 py-1.5 rounded-full border border-dashed border-amber-400 bg-amber-50/70 text-amber-800 font-bold whitespace-nowrap shrink-0 hover:bg-amber-100 transition"
                      >
                        + New Godown
                      </button>
                    </div>
                  )}

                  {/* Search + One-Tap Starter Templates */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={inventorySearch}
                          onChange={(e) => setInventorySearch(e.target.value)}
                          placeholder="Search item name (e.g. Cement, Paint, Pipe, Steel)..."
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
                        <button
                          type="button"
                          onClick={() => setInventoryLowOnly(false)}
                          className={`px-3 py-1.5 rounded-lg transition ${!inventoryLowOnly ? "bg-white text-slate-950 shadow-xs" : "text-slate-600"}`}
                        >
                          All ({filteredInventory.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setInventoryLowOnly(true)}
                          className={`px-3 py-1.5 rounded-lg transition ${inventoryLowOnly ? "bg-amber-500 text-white shadow-xs" : "text-slate-600"}`}
                        >
                          Low Stock ({lowCount})
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] pt-0.5">
                      <span className="text-slate-400 font-semibold shrink-0">Quick Add:</span>
                      {[
                        { name: "UltraTech Cement 50kg", category: "Cement", unit: "Bags", unitCost: "390", minThreshold: "20" },
                        { name: "TMT Steel Bar", category: "Steel", unit: "Kg", unitCost: "65", minThreshold: "100" },
                        { name: "Red Bricks (A-Class)", category: "Bricks", unit: "Pcs", unitCost: "8", minThreshold: "500" },
                        { name: "PVC Water Pipe 1-inch", category: "Plumbing", unit: "Pcs", unitCost: "145", minThreshold: "15" },
                        { name: "Exterior Paint 20L", category: "Equipment", unit: "Buckets", unitCost: "2450", minThreshold: "5" },
                      ].map((tpl) => (
                        <button
                          key={tpl.name}
                          type="button"
                          onClick={() => {
                            setInventoryForm({
                              siteId: "",
                              name: tpl.name,
                              category: tpl.category,
                              unit: tpl.unit,
                              currentStock: "",
                              minThreshold: tpl.minThreshold,
                              unitCost: tpl.unitCost,
                            });
                            setModalOpen("inventory");
                          }}
                          className="px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold whitespace-nowrap shrink-0"
                        >
                          + {tpl.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Easy Stock Cards Grid */}
                  {easyItems.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
                      <Package className="w-10 h-10 text-slate-400 mx-auto" />
                      <h3 className="font-bold text-slate-900 text-base">
                        {inventoryLowOnly ? "No Low Stock Items!" : "Your Stock List is Empty"}
                      </h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        {inventoryLowOnly
                          ? "All your items have healthy stock right now."
                          : "Tap Add New Item or use a Quick Add button above to start tracking your shop's stock in seconds."}
                      </p>
                      {!inventoryLowOnly && (
                        <button
                          type="button"
                          onClick={() => setModalOpen("inventory")}
                          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
                        >
                          + Add First Item
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {easyItems.map((item) => {
                        const isOut = item.currentStock === 0;
                        const isLow = !isOut && (item.currentStock <= item.minThreshold || item.status === "low_stock");
                        const customVal = easyStockCustomDelta[item.id] ?? "";
                        return (
                          <div
                            key={item.id}
                            className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3.5 transition ${isOut
                              ? "border-red-300 bg-red-50/20"
                              : isLow
                                ? "border-amber-300 bg-amber-50/20"
                                : "border-slate-200"
                              }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                    {item.category}
                                  </span>
                                  {isOut ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                                      Out of Stock
                                    </span>
                                  ) : isLow ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                      Low Stock (Min {item.minThreshold})
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      In Stock
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-extrabold text-slate-950 text-sm mt-1.5 truncate">{item.name}</h3>
                                <p className="text-[11px] text-slate-500 truncate">{item.warehouseName || item.siteName}</p>
                              </div>
                              {userRole === "owner" && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingInventoryId === item.id) {
                                        setEditingInventoryId(null);
                                      } else {
                                        setEditingInventoryId(item.id);
                                        setInventoryEditForm({
                                          unitCost: String(item.unitCost),
                                          minThreshold: String(item.minThreshold),
                                        });
                                      }
                                    }}
                                    title="Edit Price & Min Alert"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteInventoryItem(item.id, item.name)}
                                    title="Delete Item"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {editingInventoryId === item.id && (
                              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2 text-[11px]">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="font-bold text-slate-700 block mb-0.5">Rate (₹/{item.unit})</label>
                                    <input
                                      type="number"
                                      value={inventoryEditForm.unitCost}
                                      onChange={(e) =>
                                        setInventoryEditForm((prev) => ({ ...prev, unitCost: e.target.value }))
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-bold"
                                    />
                                  </div>
                                  <div>
                                    <label className="font-bold text-slate-700 block mb-0.5">Min Alert</label>
                                    <input
                                      type="number"
                                      value={inventoryEditForm.minThreshold}
                                      onChange={(e) =>
                                        setInventoryEditForm((prev) => ({ ...prev, minThreshold: e.target.value }))
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-bold"
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingInventoryId(null)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveInventoryEdit(item.id)}
                                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold"
                                  >
                                    Save Rate
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex items-baseline justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Available</span>
                                <span className={`text-xl font-black ${isOut ? "text-red-600" : isLow ? "text-amber-700" : "text-slate-950"}`}>
                                  {item.currentStock} <span className="text-xs font-bold text-slate-600">{item.unit}</span>
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  ₹{item.unitCost.toLocaleString("en-IN")} / {item.unit}
                                </span>
                                <span className="text-xs font-extrabold text-slate-800">
                                  Worth ₹{(item.currentStock * item.unitCost).toLocaleString("en-IN")}
                                </span>
                              </div>
                            </div>

                            {/* One-Tap Quick Stock In / Out Buttons */}
                            <div className="space-y-2">
                              <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(item.id, -10)}
                                  className="py-2 rounded-xl border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 active:scale-95 transition"
                                >
                                  -10
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(item.id, -1)}
                                  className="py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 transition"
                                >
                                  -1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(item.id, 1)}
                                  className="py-2 rounded-xl border border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 active:scale-95 transition"
                                >
                                  +1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(item.id, 10)}
                                  className="py-2 rounded-xl border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition"
                                >
                                  +10
                                </button>
                              </div>

                              {/* Inline Custom Qty Adjuster */}
                              <div className="flex items-center gap-1.5 text-xs">
                                <input
                                  type="number"
                                  min="1"
                                  placeholder="Enter qty..."
                                  value={customVal}
                                  onChange={(e) =>
                                    setEasyStockCustomDelta((prev) => ({ ...prev, [item.id]: e.target.value }))
                                  }
                                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const amt = Math.abs(Number(customVal) || 0);
                                    if (!amt) return;
                                    handleQuickAdjustStock(item.id, amt);
                                    setEasyStockCustomDelta((prev) => ({ ...prev, [item.id]: "" }));
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 active:scale-95 transition shrink-0"
                                >
                                  + Stock In
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const amt = Math.abs(Number(customVal) || 0);
                                    if (!amt) return;
                                    handleQuickAdjustStock(item.id, -amt);
                                    setEasyStockCustomDelta((prev) => ({ ...prev, [item.id]: "" }));
                                  }}
                                  className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold hover:bg-red-100 active:scale-95 transition shrink-0"
                                >
                                  - Sold
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {activeView === "inventory" && (!isSimpleMode || showAdvancedInventory) && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-2">
                      <Warehouse className="w-3.5 h-3.5 text-amber-600" />
                      Multi-Location Logistics &amp; Yard Management
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Warehouse &amp; Stock Inventory</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Central Stockyards (Hubs) ↔ Site Stores (Spokes) ↔ Retail Shops. Track stock transfers (MTN), GRN QC, and Issue Slips (MIS).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isSimpleMode && (
                      <button
                        type="button"
                        onClick={() => setShowAdvancedInventory(false)}
                        className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
                      >
                        ← Back to Easy Stock Mode
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalOpen("warehouse")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold shadow-xs hover:bg-amber-100 transition"
                    >
                      <Warehouse className="w-3.5 h-3.5" />
                      <span>+ Add Warehouse</span>
                    </button>
                    {inventoryTab === "stock" && (
                      <button
                        onClick={() => setModalOpen("inventory")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add Stock Item</span>
                      </button>
                    )}
                    {inventoryTab === "transfers" && (
                      <button
                        onClick={() => setModalOpen("transfer")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>+ Create Material Transfer (MTN)</span>
                      </button>
                    )}
                    {inventoryTab === "grn" && (
                      <button
                        onClick={() => setModalOpen("grn")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>+ Log Inward GRN Receipt</span>
                      </button>
                    )}
                    {inventoryTab === "issues" && (
                      <button
                        onClick={() => setModalOpen("issue")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>+ Issue Material (MIS)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Warehouse Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Total Inventory Asset Value</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">₹{totalInventoryValuationInr.toLocaleString("en-IN")}</p>
                    <p className="text-[11px] text-slate-500 mt-1">Valued at Weighted Average Cost (WAC)</p>
                  </div>
                  <div
                    onClick={() => setInventoryTab("warehouses")}
                    className={`bg-white p-5 rounded-2xl border shadow-sm cursor-pointer transition hover:-translate-y-0.5 hover:border-amber-400 ${inventoryTab === "warehouses" ? "border-amber-500 ring-1 ring-amber-400/40" : "border-slate-200"
                      }`}
                  >
                    <span className="text-xs font-semibold text-slate-500">Central Hubs &amp; Yards</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">{data.warehouses?.length || 0} Locations</p>
                    <p className="text-[11px] text-amber-700 font-semibold mt-1">Click to view or add warehouses →</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">In-Transit Transfers</span>
                    <p className="text-2xl font-bold text-amber-700 mt-1">
                      {(data.stockTransfers || []).filter((t) => t.status === "in_transit").length} MTNs
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Moving on Vehicles</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Inward GRN Receipts</span>
                    <p className="text-2xl font-bold text-emerald-700 mt-1">{data.goodsReceiptNotes?.length || 0} Inspected</p>
                    <p className="text-[11px] text-slate-500 mt-1">Passed QC Verification</p>
                  </div>
                </div>

                {/* Sub-Tabs Bar */}
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
                  <button
                    onClick={() => setInventoryTab("stock")}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${inventoryTab === "stock" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    1. Multi-Location Stock Ledger
                  </button>
                  <button
                    onClick={() => setInventoryTab("warehouses")}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${inventoryTab === "warehouses" ? "bg-amber-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    2. Warehouses &amp; Godowns ({(data.warehouses || []).length})
                  </button>
                  <button
                    onClick={() => setInventoryTab("transfers")}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${inventoryTab === "transfers" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    3. Material Stock Transfers (MTN / STO)
                  </button>
                  <button
                    onClick={() => setInventoryTab("grn")}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${inventoryTab === "grn" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    4. Goods Receipt Notes (GRN)
                  </button>
                  <button
                    onClick={() => setInventoryTab("issues")}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${inventoryTab === "issues" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    5. Material Issue Slips (MIS)
                  </button>
                </div>

                {/* TAB 1: MULTI-LOCATION STOCK LEDGER */}
                {inventoryTab === "stock" && (
                  <div className="space-y-4">
                    {((data.warehouses || []).length > 0 || selectedWarehouseFilter !== "all") && (
                      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-600 mr-1 flex items-center gap-1">
                            <Warehouse className="w-3.5 h-3.5 text-amber-600" />
                            <span>Filter Warehouse:</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedWarehouseFilter("all")}
                            className={`px-2.5 py-1 rounded-lg font-semibold transition ${selectedWarehouseFilter === "all"
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                          >
                            All Locations
                          </button>
                          {(data.warehouses || []).map((wh) => (
                            <button
                              key={wh.id}
                              type="button"
                              onClick={() => setSelectedWarehouseFilter(selectedWarehouseFilter === wh.id ? "all" : wh.id)}
                              className={`px-2.5 py-1 rounded-lg font-semibold transition ${selectedWarehouseFilter === wh.id
                                ? "bg-amber-600 text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-800"
                                }`}
                            >
                              {wh.name} ({wh.code})
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setModalOpen("warehouse")}
                          className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-bold hover:bg-amber-100 transition"
                        >
                          + New Warehouse
                        </button>
                      </div>
                    )}
                    {filteredInventory.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                        <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                        <h3 className="font-bold text-slate-900 text-base">No Inventory Recorded</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Add cement, steel, bricks, sand, or electrical materials to track site and warehouse stock.
                        </p>
                        <button
                          onClick={() => setModalOpen("inventory")}
                          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          + Add Inventory Stock
                        </button>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                            <tr>
                              <th className="px-5 py-3.5">Material Name</th>
                              <th className="px-5 py-3.5">Storage Bay / Hub</th>
                              <th className="px-5 py-3.5">Category</th>
                              <th className="px-5 py-3.5">Current Stock</th>
                              <th className="px-5 py-3.5">Min Alert</th>
                              <th className="px-5 py-3.5">Est. Unit Cost</th>
                              <th className="px-5 py-3.5">Total Valuation</th>
                              <th className="px-5 py-3.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {filteredInventory.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-5 py-4 font-bold text-slate-950">
                                  {item.name}
                                  <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                                    HSN: {item.hsnCode || "2523"} • Batch: {item.batchNo || "BATCH-01"}
                                  </span>
                                </td>
                                <td className="px-5 py-4 font-medium text-slate-800">
                                  {item.warehouseName || item.siteName}
                                  <span className="block text-[10px] text-slate-400 font-mono">
                                    {item.storageBay || "Main Rack A"}
                                  </span>
                                </td>
                                <td className="px-5 py-4">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                    {item.category}
                                  </span>
                                </td>
                                <td className="px-5 py-4 font-bold text-slate-900">
                                  {item.currentStock} {item.unit}
                                </td>
                                <td className="px-5 py-4 text-slate-500">
                                  {item.minThreshold} {item.unit}
                                </td>
                                <td className="px-5 py-4 font-medium text-slate-800">
                                  ₹{item.unitCost.toLocaleString("en-IN")} / {item.unit}
                                </td>
                                <td className="px-5 py-4 font-bold text-slate-950">
                                  ₹{(item.currentStock * item.unitCost).toLocaleString("en-IN")}
                                </td>
                                <td className="px-5 py-4">
                                  {item.status === "healthy" && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                                      Healthy
                                    </span>
                                  )}
                                  {item.status === "low_stock" && (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200 flex items-center gap-1 w-fit">
                                      <AlertTriangle className="w-3 h-3" />
                                      Low Stock
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: WAREHOUSES & GODOWNS DIRECTORY */}
                {inventoryTab === "warehouses" && (
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">Central Warehouses, Stockyards &amp; Site Godowns</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Create hubs or godowns, track storage capacity, and assign inventory directly to any warehouse.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setModalOpen("warehouse")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 transition shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add New Warehouse</span>
                      </button>
                    </div>

                    {(data.warehouses || []).length === 0 ? (
                      <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                        <Warehouse className="w-10 h-10 text-amber-500 mx-auto mb-3" />
                        <h3 className="font-bold text-slate-900 text-base">No Warehouses or Godowns Added Yet</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Add your central warehouse, stockyard, or site store shed so your team can assign stock and log MTN transfers accurately.
                        </p>
                        <button
                          type="button"
                          onClick={() => setModalOpen("warehouse")}
                          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                        >
                          + Add First Warehouse
                        </button>
                      </div>
                    ) : (
                      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {(data.warehouses || []).map((wh) => {
                          const whItems = data.inventory.filter(
                            (item) => item.warehouseId === wh.id || item.warehouseName === wh.name || item.siteName === wh.name
                          );
                          const whValuation = whItems.reduce((acc, item) => acc + item.currentStock * item.unitCost, 0);
                          return (
                            <div
                              key={wh.id}
                              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-amber-300 transition"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                                    {wh.code}
                                  </span>
                                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                                    {wh.type === "central_hub" ? "Central Hub / Godown" : "Site Store / Shed"}
                                  </span>
                                </div>
                                <h3 className="font-bold text-slate-950 text-base mt-3">{wh.name}</h3>
                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{wh.location}, {wh.city}</span>
                                </p>

                                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                                  <div className="p-2.5 rounded-xl bg-slate-50">
                                    <span className="text-[10px] text-slate-500 block">Stock SKUs</span>
                                    <b className="text-slate-900">{whItems.length} Items</b>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-slate-50">
                                    <span className="text-[10px] text-slate-500 block">Stock Value</span>
                                    <b className="text-emerald-700">₹{whValuation.toLocaleString("en-IN")}</b>
                                  </div>
                                </div>

                                <div className="mt-3 space-y-1 text-xs text-slate-600">
                                  <p className="flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                    <span>In-Charge: <b>{wh.managerName}</b></span>
                                  </p>
                                  <p className="flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{wh.contactPhone} • <b>{Number(wh.capacitySqft || 0).toLocaleString("en-IN")} sq.ft</b></span>
                                  </p>
                                </div>
                              </div>

                              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedWarehouseFilter(wh.id);
                                      setInventoryTab("stock");
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 transition"
                                  >
                                    View Stock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setInventoryForm((prev) => ({ ...prev, siteId: `wh:${wh.id}` }));
                                      setModalOpen("inventory");
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 transition"
                                  >
                                    + Stock
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteWarehouse(wh.id, wh.name)}
                                  title="Delete Warehouse"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: MATERIAL STOCK TRANSFERS (MTN) */}
                {inventoryTab === "transfers" && (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                    <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                      <h3 className="font-bold text-slate-900 text-sm">Material Transfer Notes (Inter-Site & Central Yard Logistics)</h3>
                      <button
                        onClick={() => setModalOpen("transfer")}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        + New Transfer
                      </button>
                    </div>
                    {(!data.stockTransfers || data.stockTransfers.length === 0) ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No material transfer notes logged. Click &quot;+ Create Material Transfer&quot; to transfer items between warehouses and sites.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">MTN #</th>
                            <th className="px-5 py-3.5">Date</th>
                            <th className="px-5 py-3.5">From Location</th>
                            <th className="px-5 py-3.5">To Destination</th>
                            <th className="px-5 py-3.5">Item & Qty</th>
                            <th className="px-5 py-3.5">Vehicle & Challan</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {data.stockTransfers.map((t) => (
                            <tr key={t.id} className="hover:bg-slate-50/70 transition">
                              <td className="px-5 py-4 font-mono font-bold text-slate-900">{t.transferNo}</td>
                              <td className="px-5 py-4">{t.transferDate}</td>
                              <td className="px-5 py-4 font-semibold text-slate-800">{t.fromLocation}</td>
                              <td className="px-5 py-4 font-semibold text-blue-700">{t.toLocation}</td>
                              <td className="px-5 py-4 font-bold text-slate-950">
                                {t.quantity} {t.unit} - {t.itemName}
                              </td>
                              <td className="px-5 py-4 text-slate-600 font-mono text-[11px]">
                                {t.vehicleNo} • {t.challanNo}
                              </td>
                              <td className="px-5 py-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-semibold capitalize ${t.status === "received"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-amber-50 text-amber-700 border border-amber-200 animate-pulse"
                                    }`}
                                >
                                  {t.status.replace("_", " ")}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                {t.status === "in_transit" ? (
                                  <button
                                    onClick={() => handleReceiveTransfer(t.id)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition"
                                  >
                                    Confirm Arrival
                                  </button>
                                ) : (
                                  <span className="text-xs text-emerald-700 font-medium">✓ Received</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {/* TAB 3: GOODS RECEIPT NOTES (GRN) */}
                {inventoryTab === "grn" && (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                    <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                      <h3 className="font-bold text-slate-900 text-sm">Inward Goods Receipt Notes (Vendor PO Inward & QC)</h3>
                      <button
                        onClick={() => setModalOpen("grn")}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        + New GRN
                      </button>
                    </div>
                    {(!data.goodsReceiptNotes || data.goodsReceiptNotes.length === 0) ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No Goods Receipt Notes generated yet. Click &quot;+ Log Inward GRN Receipt&quot; to inspect inward materials.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">GRN #</th>
                            <th className="px-5 py-3.5">PO Ref</th>
                            <th className="px-5 py-3.5">Vendor Name</th>
                            <th className="px-5 py-3.5">Delivery Destination</th>
                            <th className="px-5 py-3.5">Material & Qty</th>
                            <th className="px-5 py-3.5">QC Verification</th>
                            <th className="px-5 py-3.5">Inspected By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {data.goodsReceiptNotes.map((g) => (
                            <tr key={g.id} className="hover:bg-slate-50/70 transition">
                              <td className="px-5 py-4 font-mono font-bold text-slate-900">{g.grnNo}</td>
                              <td className="px-5 py-4 font-mono text-slate-600">{g.poNumber}</td>
                              <td className="px-5 py-4 font-bold text-slate-900">{g.vendorName}</td>
                              <td className="px-5 py-4">{g.destination}</td>
                              <td className="px-5 py-4 font-extrabold text-slate-950">
                                {g.quantity} {g.unit} - {g.itemName}
                              </td>
                              <td className="px-5 py-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${g.qcStatus === "passed"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                                    }`}
                                >
                                  QC {g.qcStatus}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-slate-600">{g.receivedBy}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {/* TAB 4: MATERIAL ISSUE SLIPS (MIS) */}
                {inventoryTab === "issues" && (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                    <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                      <h3 className="font-bold text-slate-900 text-sm">Material Issue Slips (Subcontractor & Gang Consumption)</h3>
                      <button
                        onClick={() => setModalOpen("issue")}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        + New Issue Slip
                      </button>
                    </div>
                    {(!data.materialIssues || data.materialIssues.length === 0) ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No material issue slips logged. Click &quot;+ Issue Material (MIS)&quot; to dispatch stock to site contractors.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">MIS #</th>
                            <th className="px-5 py-3.5">Date</th>
                            <th className="px-5 py-3.5">Store Location</th>
                            <th className="px-5 py-3.5">Issued To (Contractor/Gang)</th>
                            <th className="px-5 py-3.5">Work Package / Floor</th>
                            <th className="px-5 py-3.5">Material & Qty Issued</th>
                            <th className="px-5 py-3.5">Authorized By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {data.materialIssues.map((m) => (
                            <tr key={m.id} className="hover:bg-slate-50/70 transition">
                              <td className="px-5 py-4 font-mono font-bold text-slate-900">{m.misNo}</td>
                              <td className="px-5 py-4">{m.date}</td>
                              <td className="px-5 py-4 text-slate-700">{m.location}</td>
                              <td className="px-5 py-4 font-bold text-slate-900">{m.contractorOrGang}</td>
                              <td className="px-5 py-4 font-semibold text-blue-700">{m.workPackage}</td>
                              <td className="px-5 py-4 font-extrabold text-slate-950">
                                {m.quantity} {m.unit} - {m.itemName}
                              </td>
                              <td className="px-5 py-4 text-slate-600">{m.issuedBy}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4. STAFF, LABOR & ATTENDANCE */}
            {activeView === "staff" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Staff, Labor & Attendance</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage monthly engineers, daily wage workers, masons, bar-benders and contractor teams.
                    </p>
                  </div>
                  <button
                    onClick={() => setModalOpen("staff")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Staff / Labor</span>
                  </button>
                </div>

                {data.staff.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No Workers or Staff Registered</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Add site engineers, daily wage masons, or contractor gangs to manage attendance and wages.
                    </p>
                    <button
                      onClick={() => setModalOpen("staff")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Register Staff Member
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">Name / Gang Name</th>
                            <th className="px-5 py-3.5">Location &amp; Trade</th>
                            <th className="px-5 py-3.5">Base Pay Rate</th>
                            <th className="px-5 py-3.5">Today Present Toggle</th>
                            <th className="px-5 py-3.5">Present Days (Month)</th>
                            <th className="px-5 py-3.5">Salary (Present Basis)</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {data.staff.map((st) => {
                            const summary = getStaffAttendanceSummary(st);
                            const todayStatus = getStaffDayStatus(st, currentDayOfMonth);
                            return (
                              <tr key={st.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-5 py-4">
                                  <div className="font-bold text-slate-950">{st.name}</div>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium capitalize">
                                    {st.roleType.replace("_", " ")}
                                  </span>
                                </td>
                                <td className="px-5 py-4">
                                  <div className="font-medium text-slate-800">{st.trade}</div>
                                  <div className="text-[11px] text-slate-500">{st.siteName}</div>
                                </td>
                                <td className="px-5 py-4 font-semibold text-slate-900">
                                  {st.dailyWage ? `₹${st.dailyWage}/day` : `₹${st.monthlySalary?.toLocaleString("en-IN")}/mo`}
                                </td>
                                <td className="px-5 py-4">
                                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                                    <button
                                      type="button"
                                      onClick={() => handleSetStaffAttendance(st.id, todayIsoDate, "present")}
                                      className={`px-2 py-1 rounded-md transition ${todayStatus === "present"
                                        ? "bg-emerald-600 text-white shadow-2xs"
                                        : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                      Present
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStaffAttendance(st.id, todayIsoDate, "half_day")}
                                      className={`px-2 py-1 rounded-md transition ${todayStatus === "half_day"
                                        ? "bg-amber-500 text-white shadow-2xs"
                                        : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                      Half
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetStaffAttendance(st.id, todayIsoDate, "absent")}
                                      className={`px-2 py-1 rounded-md transition ${todayStatus === "absent"
                                        ? "bg-red-600 text-white shadow-2xs"
                                        : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                      Absent
                                    </button>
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
                                <td className="px-5 py-4 font-extrabold text-emerald-700 text-sm">
                                  ₹{summary.earnedSalary.toLocaleString("en-IN")}
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <button
                                    onClick={() => setSelectedStaffForPayslip(st)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                                  >
                                    <Printer className="w-3 h-3" />
                                    <span>Payslip</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Monthly Attendance Calendar & Present-Basis Salary Breakdown */}
                    {(() => {
                      const activeStaff =
                        data.staff.find((s) => s.id === selectedCalendarStaffId) || data.staff[0];
                      if (!activeStaff) return null;
                      const calSummary = getStaffAttendanceSummary(activeStaff);
                      return (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                              <h2 className="text-sm font-bold text-slate-950">
                                Monthly Attendance Calendar ({currentYearMonth}) — {activeStaff.name}
                              </h2>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Click any date cell below to toggle Present (P) → Half Day (H) → Absent (A). Salary updates automatically on present basis.
                              </p>
                            </div>
                            <ModernSelect
                              value={activeStaff.id}
                              onChange={(e) => setSelectedCalendarStaffId(Number(e.target.value))}
                              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
                            >
                              {data.staff.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} ({s.trade})
                                </option>
                              ))}
                            </ModernSelect>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                              <span className="text-emerald-700 font-semibold">Present Days</span>
                              <p className="text-lg font-extrabold text-emerald-900 mt-0.5">{calSummary.present} Days</p>
                            </div>
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                              <span className="text-amber-700 font-semibold">Half Days (0.5x)</span>
                              <p className="text-lg font-extrabold text-amber-900 mt-0.5">{calSummary.half} Days</p>
                            </div>
                            <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                              <span className="text-red-700 font-semibold">Absent Days</span>
                              <p className="text-lg font-extrabold text-red-900 mt-0.5">{calSummary.absent} Days</p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-900 text-white">
                              <span className="text-slate-300 font-semibold">Earned Salary (Present Basis)</span>
                              <p className="text-lg font-extrabold text-emerald-400 mt-0.5">
                                ₹{calSummary.earnedSalary.toLocaleString("en-IN")}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-7 gap-2 pt-2">
                            {Array.from({ length: daysInCurrentMonth }, (_, idx) => idx + 1).map((dayNum) => {
                              const status = getStaffDayStatus(activeStaff, dayNum);
                              const dateKey = `${currentYearMonth}-${String(dayNum).padStart(2, "0")}`;
                              const nextStatus =
                                status === "present" ? "half_day" : status === "half_day" ? "absent" : "present";
                              return (
                                <button
                                  key={dayNum}
                                  type="button"
                                  onClick={() => handleSetStaffAttendance(activeStaff.id, dateKey, nextStatus)}
                                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${status === "present"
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
                                    {status === "present" ? "P" : status === "half_day" ? "H" : status === "absent" ? "A" : "—"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            )}

            {/* 5. SALES, CUSTOMER ORDERS & POS + LENA HAI (UDHAR) */}
            {activeView === "sales" && (
              <SalesOrdersView
                data={data}
                isSimpleMode={isSimpleMode}
                isProductBased={data.businessProfile?.accountType === "product_based"}
                salesTab={salesTab}
                setSalesTab={setSalesTab}
                setModalOpen={setModalOpen}
                totalSalesInr={totalSalesInr}
                totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                exportSalesCSV={exportSalesCSV}
                handleMarkSalePaid={handleMarkSalePaid}
                setSelectedInvoiceForBill={setSelectedInvoiceForBill}
                setSelectedShopBillForPrint={setSelectedShopBillForPrint}
                handleAdvanceOrderStatus={handleAdvanceOrderStatus}
                handleMarkOrderPaid={handleMarkOrderPaid}
                handleConvertOrderToSale={handleConvertOrderToSale}
              />
            )}

            {/* 6. PURCHASES & SUPPLIER DENA HAI */}
            {activeView === "purchases" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                      {isSimpleMode ? "Maal Kharid & Supplier Dena Hai" : "Purchases & Vendor Purchase Orders"}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      {isSimpleMode
                        ? "Track supplier purchases, inward delivery status, and pending supplier payments (Dena Hai)."
                        : data.businessProfile?.accountType === "product_based"
                          ? "Create supplier purchase orders to restock your shops, godowns, and wholesale inventory."
                          : "Manage material procurement, vendor GSTIN, and on-site delivery tracking."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={exportPurchasesCSV}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>Export CSV</span>
                    </button>
                    <button
                      onClick={() => setModalOpen("purchase")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isSimpleMode ? "+ Add Purchase" : "Create Purchase Order"}</span>
                    </button>
                  </div>
                </div>

                {/* Supplier Dena Hai Strip */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <span className="text-[11px] font-semibold text-slate-500">Total Purchases</span>
                    <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5 truncate">
                      ₹{totalPurchasesInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="bg-emerald-50/70 p-3.5 sm:p-4 rounded-2xl border border-emerald-200 shadow-xs">
                    <span className="text-[11px] font-semibold text-emerald-800">Paid to Suppliers</span>
                    <p className="text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5 truncate">
                      ₹{Math.max(0, totalPurchasesInr - totalCreditorsPayablesInr).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="bg-red-50/70 p-3.5 sm:p-4 rounded-2xl border border-red-200 shadow-xs">
                    <span className="text-[11px] font-semibold text-red-900">Dena Hai (Pending Pay)</span>
                    <p className="text-base sm:text-xl font-extrabold text-red-700 mt-0.5 truncate">
                      ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {data.purchases.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No Purchase Orders Created</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {data.businessProfile?.accountType === "product_based"
                        ? "Create supplier purchase orders to restock your shops, godowns, and wholesale inventory."
                        : "Create purchase orders for steel rebars, cement, concrete, and construction equipment."}
                    </p>
                    <button
                      onClick={() => setModalOpen("purchase")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Create New PO
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                        <tr>
                          <th className="px-5 py-3.5">PO Number</th>
                          <th className="px-5 py-3.5">Vendor Name</th>
                          <th className="px-5 py-3.5">Items Summary</th>
                          <th className="px-5 py-3.5">
                            {data.businessProfile?.accountType === "product_based" ? "Shop / Godown" : "Site"}
                          </th>
                          <th className="px-5 py-3.5">Total Amount</th>
                          <th className="px-5 py-3.5">Delivery Status</th>
                          <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {data.purchases.map((po) => (
                          <tr key={po.id} className="hover:bg-slate-50/70 transition">
                            <td className="px-5 py-4 font-mono font-bold text-slate-900">{po.poNumber}</td>
                            <td className="px-5 py-4 font-bold text-slate-950">{po.vendorName}</td>
                            <td className="px-5 py-4 text-slate-600">{po.itemsSummary}</td>
                            <td className="px-5 py-4">{po.siteName}</td>
                            <td className="px-5 py-4 font-extrabold text-slate-950">
                              ₹{po.totalAmount.toLocaleString("en-IN")}
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold capitalize ${po.deliveryStatus === "delivered"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : po.deliveryStatus === "in_transit"
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                                  }`}
                              >
                                {po.deliveryStatus.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                {po.deliveryStatus === "ordered" && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePurchaseDelivery(po.id, "in_transit")}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold hover:bg-amber-100 transition"
                                  >
                                    In Transit
                                  </button>
                                )}
                                {po.deliveryStatus !== "delivered" && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePurchaseDelivery(po.id, "delivered")}
                                    className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                                  >
                                    Delivered
                                  </button>
                                )}
                                {po.paymentStatus !== "paid" && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPurchasePaid(po.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Mark Paid</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => setSelectedPoForBill(po)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 font-semibold border border-slate-200 hover:bg-slate-200 transition shadow-2xs"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>View PO Slip</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 7. REPORTS & P&L FINANCIAL STATEMENT */}
            {activeView === "reports" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Financial Reports & P&L Statement</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      GST 18% reconciliation, site-wise margins, sales revenue vs procurement expenses.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={exportSalesCSV}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>Download Sales CSV</span>
                    </button>
                    <button
                      onClick={exportPurchasesCSV}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download Purchases CSV</span>
                    </button>
                  </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Gross Sales Billed</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">₹{totalSalesInr.toLocaleString("en-IN")}</p>
                    <p className="text-[11px] text-slate-500 mt-1">Base: ₹{totalSalesBaseInr.toLocaleString("en-IN")}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Procurements & POs</span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">₹{totalPurchasesInr.toLocaleString("en-IN")}</p>
                    <p className="text-[11px] text-slate-500 mt-1">Materials & Subcontracts</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Net Gross Margin</span>
                    <p className={`text-2xl font-bold mt-1 ${grossProfitInr >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                      ₹{grossProfitInr.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {totalSalesInr > 0 ? `${((grossProfitInr / totalSalesInr) * 100).toFixed(1)}% Margin` : "0% Margin"}
                    </p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm">
                    <span className="text-xs font-semibold text-blue-900">Net GST Output Liability</span>
                    <p className="text-2xl font-bold text-blue-950 mt-1">₹{netGstPayableInr.toLocaleString("en-IN")}</p>
                    <p className="text-[11px] text-blue-700 mt-1">After 18% Input Tax Credit</p>
                  </div>
                </div>

                {/* Site-wise P&L Table */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                    Site-Wise Revenue & Expense Ledger
                  </h3>

                  {data.sites.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                      No sites available yet. Add projects to see site-wise profitability and revenue allocation.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <tr>
                            <th className="px-4 py-3">Site Code</th>
                            <th className="px-4 py-3">Project Name</th>
                            <th className="px-4 py-3">Budget</th>
                            <th className="px-4 py-3">Sales Invoiced</th>
                            <th className="px-4 py-3">Purchases Spent</th>
                            <th className="px-4 py-3">Net Site Margin</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {data.sites.map((site) => {
                            const siteSales = data.sales
                              .filter((s) => s.siteId === site.id)
                              .reduce((acc, s) => acc + s.totalAmount, 0);
                            const sitePurchases = data.purchases
                              .filter((p) => p.siteId === site.id)
                              .reduce((acc, p) => acc + p.totalAmount, 0);
                            const siteMargin = siteSales - sitePurchases;

                            return (
                              <tr key={site.id} className="hover:bg-slate-50/60 transition">
                                <td className="px-4 py-3.5 font-bold font-mono text-blue-700">{site.code}</td>
                                <td className="px-4 py-3.5 font-bold text-slate-900">{site.name}</td>
                                <td className="px-4 py-3.5">₹{site.budget.toLocaleString("en-IN")}</td>
                                <td className="px-4 py-3.5 font-semibold text-emerald-700">
                                  ₹{siteSales.toLocaleString("en-IN")}
                                </td>
                                <td className="px-4 py-3.5 font-semibold text-slate-800">
                                  ₹{sitePurchases.toLocaleString("en-IN")}
                                </td>
                                <td className={`px-4 py-3.5 font-bold ${siteMargin >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                                  ₹{siteMargin.toLocaleString("en-IN")}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* ============================================================== */}
                {/* EXECUTIVE VISUAL ANALYTICS & MATERIAL RADAR */}
                {/* ============================================================== */}
                <div className="grid lg:grid-cols-3 gap-6">
                  {/* 1. Cashflow Ledger Visual Chart */}
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-emerald-600" />
                          Cashflow & Financial Realization
                        </h3>
                        <p className="text-xs text-slate-500">Sales Invoiced vs Material Purchases Outflow</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-emerald-600" />
                          <span className="text-slate-600 font-medium">Billed Sales</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-slate-800" />
                          <span className="text-slate-600 font-medium">Vendor Outflow</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      {data.businessProfile?.accountType === "product_based" ? (
                        (data.shopSales || []).length === 0 && data.sales.length === 0 ? (
                          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                            Record POS counter bills or GST sales to see retail cashflow &amp; turnover breakdown.
                          </div>
                        ) : (
                          (data.shops || []).slice(0, 4).map((shop) => {
                            const posSales = (data.shopSales || [])
                              .filter((b) => b.shopId === shop.id)
                              .reduce((acc, b) => acc + b.totalAmount, 0);
                            const maxVal = Math.max(posSales, shop.monthlyTurnoverInr || 100000, 1);
                            return (
                              <div key={shop.id} className="space-y-1.5">
                                <div className="flex justify-between text-xs font-semibold text-slate-800">
                                  <span>{shop.name} ({shop.code})</span>
                                  <span className="font-mono text-emerald-700">₹{posSales.toLocaleString("en-IN")} POS</span>
                                </div>
                                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-600 rounded-full"
                                    style={{ width: `${Math.min(100, Math.max(8, (posSales / maxVal) * 100))}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })
                        )
                      ) : data.sites.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                          Add project sites to generate comparative cashflow charts.
                        </div>
                      ) : (
                        data.sites.slice(0, 4).map((site) => {
                          const siteSales = data.sales.filter((s) => s.siteId === site.id).reduce((acc, cur) => acc + cur.totalAmount, 0);
                          const sitePurchases = data.purchases.filter((p) => p.siteId === site.id).reduce((acc, cur) => acc + cur.totalAmount, 0);
                          const maxVal = Math.max(siteSales, sitePurchases, site.budget * 0.4, 100000);
                          const salesPct = Math.min(100, Math.round((siteSales / maxVal) * 100));
                          const purchasePct = Math.min(100, Math.round((sitePurchases / maxVal) * 100));

                          return (
                            <div key={site.id} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                                <span>{site.name} ({site.code})</span>
                                <span className="text-[11px] text-slate-500 font-mono">
                                  Invoiced: ₹{(siteSales / 100000).toFixed(1)}L | Spent: ₹{(sitePurchases / 100000).toFixed(1)}L
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                  <div
                                    className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(5, salesPct)}%` }}
                                    title={`Sales: ₹${siteSales.toLocaleString("en-IN")}`}
                                  />
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                  <div
                                    className="bg-slate-800 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(5, purchasePct)}%` }}
                                    title={`Purchases: ₹${sitePurchases.toLocaleString("en-IN")}`}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* 2. Critical Material Health Radar */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Package className="w-4 h-4 text-amber-500" />
                          Critical Material Stock
                        </h3>
                        <button
                          onClick={() => setActiveView("inventory")}
                          className="text-xs text-slate-700 hover:text-slate-950 font-semibold inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition"
                        >
                          <span>View All</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {data.inventory.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                          No materials in stock ledger yet.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {data.inventory.slice(0, 4).map((item) => {
                            const isLow = item.currentStock <= item.minThreshold;
                            const pct = Math.min(100, Math.round((item.currentStock / (item.minThreshold * 2.5)) * 100));
                            return (
                              <div
                                key={item.id}
                                onClick={() => setActiveView("inventory")}
                                className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-slate-300 hover:shadow-xs cursor-pointer transition text-xs"
                              >
                                <div className="flex items-center justify-between font-semibold text-slate-900">
                                  <span>{item.name}</span>
                                  <span className={`font-mono text-[11px] ${isLow ? "text-amber-700 font-bold" : "text-emerald-700"}`}>
                                    {item.currentStock} {item.unit}
                                  </span>
                                </div>
                                <div className="mt-1.5 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${isLow ? "bg-amber-500" : "bg-emerald-500"}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Labor Run Rate Quick Badge */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Active Labor Today:</span>
                      <span className="font-bold text-slate-900 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-600" />
                        {totalLaborActive} Workers On-Site
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 8. VENDORS DIRECTORY */}
            {activeView === "vendors" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Vendors & Subcontractors</h1>
                    <p className="text-xs text-slate-500 mt-1">Verified suppliers for steel, RMC, cement, aggregates, and machinery.</p>
                  </div>
                  <button
                    onClick={() => setModalOpen("vendor")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Vendor</span>
                  </button>
                </div>

                {data.vendors.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <Store className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No Vendors Registered</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Add your cement mills, steel traders, and RMC plant suppliers to manage procurement.
                    </p>
                    <button
                      onClick={() => setModalOpen("vendor")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Register Vendor
                    </button>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-6">
                    {data.vendors.map((v) => (
                      <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="flex items-start justify-between">
                          <h3 className="font-bold text-slate-950 text-base">{v.name}</h3>
                          <span className="text-xs font-bold text-amber-700 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                            ★ {v.rating}
                          </span>
                        </div>
                        <p className="text-xs text-blue-700 font-semibold mt-1">{v.category}</p>
                        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                          <p className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Contact: <b>{v.contactPerson}</b></p>
                          <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Phone: <b>{v.phone}</b></p>
                          <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> Location: <b>{v.city}</b></p>
                          <p className="font-mono text-[11px] text-slate-500">GSTIN: {v.gstin}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 9. TENDERS & EMD BIDS */}
            {activeView === "tenders" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Tenders & Infrastructure Bidding</h1>
                    <p className="text-xs text-slate-500 mt-1">Track government tenders (NHAI, CPWD, PWD) and private bidding with EMD amounts.</p>
                  </div>
                  <button
                    onClick={() => setModalOpen("tender")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Track New Tender</span>
                  </button>
                </div>

                {data.tenders.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No Tenders Tracked Yet</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Add upcoming CPWD, NHAI, or private civil infrastructure tenders with EMD and submission dates.
                    </p>
                    <button
                      onClick={() => setModalOpen("tender")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Track Tender
                    </button>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    {data.tenders.map((tender) => (
                      <div key={tender.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 px-2 py-0.5 rounded bg-slate-100">
                              {tender.tenderNumber}
                            </span>
                            <h3 className="font-bold text-slate-950 text-base mt-2">{tender.title}</h3>
                            <p className="text-xs text-slate-500 mt-1 font-medium">🏛️ {tender.authority}</p>
                          </div>
                          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200 capitalize shrink-0">
                            {tender.status.replace("_", " ")}
                          </span>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-slate-500">Estimated Project Value:</span>
                            <p className="font-extrabold text-slate-950 text-base mt-0.5">
                              ₹{tender.estimatedValue.toLocaleString("en-IN")}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">EMD Required:</span>
                            <p className="font-extrabold text-slate-950 text-base mt-0.5">
                              ₹{tender.emdAmount.toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                          <span>Submission Deadline: <b>{tender.deadline}</b></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 10. DAILY PROGRESS REPORTS (DPR) */}
            {activeView === "dpr" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Daily Progress Reports (DPR)</h1>
                    <p className="text-xs text-slate-500 mt-1">Verified daily logs submitted by Site Engineers and confirmed by the Owner.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setModalOpen("dpr")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Log DPR Directly</span>
                    </button>
                    <button
                      onClick={() => setActiveView("ai_chat")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 transition"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Submit via AI Chatbot</span>
                    </button>
                  </div>
                </div>

                {data.dailyReports.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <ClipboardList className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">No DPR Reports Logged</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Record daily weather, active labor, concrete casting, and site blockers.
                    </p>
                    <button
                      onClick={() => setModalOpen("dpr")}
                      className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Log Daily Progress
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.dailyReports.map((report) => (
                      <div key={report.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="font-bold text-slate-950 text-base">{report.siteName}</h3>
                            <p className="text-xs text-slate-500">Report Date: {report.date} • Weather: {report.weather}</p>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Owner Approved
                          </span>
                        </div>

                        <div className="mt-4 grid md:grid-cols-2 gap-6 text-xs">
                          <div>
                            <p className="font-bold text-slate-900 mb-1">Work Completed:</p>
                            <p className="text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                              {report.workCompleted}
                            </p>
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 mb-1">Active Machinery & Labor:</p>
                            <p className="text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                              {report.machineryActive} • <b>{report.laborCount} Workers</b> active on site.
                            </p>
                            {report.blockers && (
                              <div className="mt-3">
                                <p className="font-bold text-amber-900 mb-1">Blockers / Delays:</p>
                                <p className="text-amber-800 bg-amber-50/50 p-2.5 rounded-lg border border-amber-200/60">
                                  {report.blockers}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex justify-between">
                          <span>Logged By: <b>{report.engineerName}</b></span>
                          <span>Verified & Committed to Records</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 11. OWNER APPROVAL QUEUE */}
            {activeView === "approvals" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-2">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    Owner Quality Control Engine
                  </div>
                  <h1 className="text-2xl font-extrabold text-slate-950">Pending Owner Confirmations</h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Site supervisors and engineers input logs via conversational AI chatbot or WhatsApp.
                    All entries are structured here. Only confirmed requests write to production database tables.
                  </p>
                </div>

                {data.approvalQueue.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                    <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-900 text-base">Approval Queue is Clear</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      When site engineers type or speak into the AI Chatbot, their structured logs appear here for your confirmation.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.approvalQueue.map((item) => (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-6 shadow-sm transition ${item.status === "pending"
                          ? "border-amber-300 ring-1 ring-amber-300/30"
                          : "border-slate-200 opacity-75"
                          }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              REQ #{item.id}
                            </span>
                            <span className="text-xs font-bold text-slate-900 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                              {item.entityType.replace("_", " ")}
                            </span>
                            <span className="text-xs text-slate-500">Site: <b>{item.siteName}</b></span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">{item.timestamp}</span>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-bold capitalize ${item.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.status === "rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                                }`}
                            >
                              {item.status}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 grid md:grid-cols-12 gap-6">
                          <div className="md:col-span-8 space-y-3">
                            <div>
                              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Raw Note from {item.submitterName} ({item.submitterRole}):
                              </p>
                              <p className="text-sm text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200 italic">
                                &quot;{item.rawAiInput}&quot;
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Structured AI Entity:
                              </p>
                              <div className="p-3 rounded-xl bg-slate-900 text-emerald-400 font-mono text-xs">
                                {JSON.stringify(item.details, null, 2)}
                              </div>
                            </div>
                          </div>

                          <div className="md:col-span-4 flex flex-col justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div>
                              <div className="flex items-center justify-between text-xs mb-2">
                                <span className="font-semibold text-slate-700">AI Confidence:</span>
                                <span className="font-bold text-emerald-700">{(item.aiConfidence * 100).toFixed(0)}%</span>
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {item.summary}
                              </p>
                            </div>

                            {item.status === "pending" ? (
                              userRole === "owner" ? (
                                <div className="mt-6 flex flex-col gap-2">
                                  <button
                                    onClick={() => handleApprovalAction(item.id, "approve")}
                                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition shadow-sm flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                    Confirm &amp; Write to Database
                                  </button>
                                  <button
                                    onClick={() => openEditApprovalModal(item)}
                                    className="w-full py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-xs hover:bg-slate-100 transition flex items-center justify-center gap-1.5"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    Edit Details Before Approving
                                  </button>
                                  <button
                                    onClick={() => handleApprovalAction(item.id, "reject")}
                                    className="w-full py-2 rounded-xl bg-white border border-red-300 text-red-700 font-semibold text-xs hover:bg-red-50 transition"
                                  >
                                    Reject Update
                                  </button>
                                </div>
                              ) : (
                                <div className="mt-6 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                                  <Lock className="w-4 h-4 shrink-0 text-amber-600" />
                                  <span>Restricted: Only the Owner can approve or reject requests.</span>
                                </div>
                              )
                            ) : (
                              <div className="mt-4 p-2.5 rounded-lg bg-white border text-center text-xs font-semibold text-slate-600">
                                {item.status === "approved" ? "✅ Live in Database" : "❌ Rejected by Owner"}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 11B. TEAM LOGINS & ROLE ACCESS (OWNER ONLY) */}
            {activeView === "team_logins" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                {userRole !== "owner" ? (
                  <div className="bg-white rounded-2xl border border-red-200 p-12 text-center shadow-sm">
                    <Lock className="w-10 h-10 text-red-500 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-950 text-lg">Access Denied — Owner Only</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Only the Owner login can create or manage logins for Supervisors, Site Engineers, Project Managers, and Managers.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h1 className="text-2xl font-extrabold text-slate-950">Team Logins & Access Control</h1>
                        <p className="text-xs text-slate-500 mt-1">
                          Create and manage restricted logins for Supervisors, Site Engineers, Project Managers, and Managers.
                        </p>
                      </div>
                      <button
                        onClick={() => setModalOpen("user_login")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>+ Create Team Login</span>
                      </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-blue-950">
                      <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Active Security Rules:</span> Logins created for <b>Supervisor</b>, <b>Site Engineer</b>, <b>Project Manager</b>, and <b>Manager</b> can submit DPRs, POS bills, and site updates, but <b>cannot approve pending requests</b> and <b>cannot create or manage user logins</b>.
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                          <tr>
                            <th className="px-5 py-3.5">Staff Member</th>
                            <th className="px-5 py-3.5">Username / Email</th>
                            <th className="px-5 py-3.5">Password</th>
                            <th className="px-5 py-3.5">Role & Permissions</th>
                            <th className="px-5 py-3.5">Assigned Site</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {(data.users || [defaultOwnerAccount]).map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50/70 transition">
                              <td className="px-5 py-4">
                                <div className="font-bold text-slate-950">{u.name}</div>
                                <div className="text-[11px] text-slate-400">{u.phone}</div>
                              </td>
                              <td className="px-5 py-4 font-mono font-semibold text-slate-800">{u.username}</td>
                              <td className="px-5 py-4 font-mono text-slate-600">{u.password}</td>
                              <td className="px-5 py-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${u.role === "owner"
                                    ? "bg-slate-900 text-white"
                                    : "bg-blue-50 text-blue-700 border border-blue-200"
                                    }`}
                                >
                                  {u.role.replace("_", " ")}
                                </span>
                                {u.role !== "owner" && (
                                  <div className="text-[10px] text-amber-700 mt-1 flex items-center gap-1 font-medium">
                                    <Lock className="w-2.5 h-2.5" /> No Approvals / No Login Creation
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-4 text-slate-700">{u.assignedSite}</td>
                              <td className="px-5 py-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${u.status === "active"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                                    }`}
                                >
                                  {u.status}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                {u.id === currentUser?.id ? (
                                  <span className="text-[11px] text-slate-400 font-semibold">Current Owner</span>
                                ) : (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      onClick={() => handleToggleUserStatus(u.id)}
                                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-[11px]"
                                    >
                                      {u.status === "active" ? "Disable" : "Enable"}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteUser(u.id)}
                                      className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-[11px]"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                )}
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

            {/* 12. SITE STAFF AI CHATBOT */}
            {activeView === "ai_chat" && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div>
                  <h1 className="text-2xl font-extrabold text-slate-950">Site Engineer &amp; Supervisor AI Chatbot</h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Site team inputs daily updates here via conversational prompts. AI parses data and stages it for Owner approval.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100dvh-230px)] min-h-[420px] max-h-[600px]">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">DAMMERZ AI Site &amp; Staff Agent</p>
                        <p className="text-[11px] text-slate-500">
                          Live Gemini Parser • Logged in: {currentUser?.name} ({userRole.replace("_", " ").toUpperCase()})
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <ModernSelect
                        value={chatSiteId}
                        onChange={(e) => setChatSiteId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                      >
                        {(data.businessProfile?.accountType === "product_based"
                          ? (data.shops || []).map((s) => ({ id: s.id, name: s.name }))
                          : data.sites.map((s) => ({ id: s.id, name: s.name }))
                        ).map((loc) => (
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
                          {msg.queuedItem && (
                            <div className="mt-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px] space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="font-bold uppercase text-indigo-700">
                                  {msg.queuedItem.entityType.replace("_", " ")}
                                </span>
                                <span className="text-emerald-700 font-semibold">
                                  {(msg.queuedItem.aiConfidence * 100).toFixed(0)}% AI Confidence
                                </span>
                              </div>
                              <p className="font-semibold text-slate-800">{msg.queuedItem.summary}</p>
                              {userRole === "owner" && (
                                <button
                                  type="button"
                                  onClick={() => handleApprovalAction(msg.queuedItem!.id, "approve")}
                                  className="mt-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
                                >
                                  ✓ Approve &amp; Save to Database
                                </button>
                              )}
                            </div>
                          )}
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

                  {/* Quick Indian Construction Prompt Chips */}
                  <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
                    <span className="text-slate-400 font-semibold shrink-0">Quick Log:</span>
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
                      👷 18 Masons & 24 Helpers Attendance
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
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type or dictate site update (e.g., 'Aaj 200 bags UltraTech cement receive hua Shree Ji se challan 4410')..."
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 bg-white"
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
            )}

            {/* 13. WHATSAPP AI AGENT & OWNER SETUP */}
            {activeView === "whatsapp" && (
              <div className="space-y-6 max-w-5xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">WhatsApp AI Agent &amp; Setup</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Connect your WhatsApp number below, then chat with your Dammerz WhatsApp AI Agent from the app or directly from your phone.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWhatsappSyncToPhone(!whatsappSyncToPhone)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-xs w-fit ${whatsappSyncToPhone
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-white border-slate-200 text-slate-600"
                      }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{whatsappSyncToPhone ? "Deliver Replies to My WhatsApp: ON" : "Deliver Replies to My WhatsApp: OFF"}</span>
                  </button>
                </div>

                {/* Owner WhatsApp Setup & Verification Card */}
                {userRole === "owner" && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                          <Smartphone className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-950 text-sm">Connect Your WhatsApp</h3>
                          <p className="text-[11px] text-slate-500">
                            Enter your WhatsApp number once and start chatting with your business AI Agent directly from WhatsApp.
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 w-fit ${(whatsappOwnerPhone || data.businessProfile?.phone)
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                      >
                        <span className="w-2 h-2 rounded-full bg-current" />
                        {(whatsappOwnerPhone || data.businessProfile?.phone)
                          ? "WhatsApp Linked"
                          : "Not Connected Yet"}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Your WhatsApp Number (with country code)
                        </label>
                        <input
                          type="tel"
                          placeholder="e.g. +91 98112 34567"
                          value={whatsappOwnerPhone || data.businessProfile?.phone || ""}
                          onChange={(e) => setWhatsappOwnerPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                      <div className="sm:col-span-7 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={whatsappSaving}
                          onClick={async () => {
                            const targetPhone = (whatsappOwnerPhone || data.businessProfile?.phone || "").trim();
                            setWhatsappSaving(true);
                            setWhatsappSetupFeedback(null);
                            try {
                              const res = await fetch("/api/whatsapp/setup", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  phone: targetPhone,
                                  sendTest: true,
                                  workspaceId,
                                  companyName: data.businessProfile?.companyName,
                                  crmStats: {
                                    salesTotal: totalSalesInr,
                                    inventoryCount: data.inventory.length,
                                    pendingCount: pendingApprovalsCount,
                                    staffCount: data.staff.length,
                                  },
                                }),
                              });
                              const json = await res.json();
                              if (!res.ok && !json.savedPhone) {
                                setWhatsappSetupFeedback({ type: "error", text: json.error || "Please enter a valid 10+ digit WhatsApp number." });
                                return;
                              }
                              if (json.savedPhone) {
                                setWhatsappOwnerPhone(json.savedPhone);
                                const nextProfile = { ...(data.businessProfile || defaultBusinessProfile), phone: json.savedPhone };
                                updateStateAndPersist((prev) => ({ ...prev, businessProfile: nextProfile }));
                                try {
                                  localStorage.setItem("dammerz_business_profile", JSON.stringify(nextProfile));
                                } catch { }
                              }
                              if (json.welcomeMessage) {
                                setWhatsappLogs((prev) => [
                                  ...prev,
                                  {
                                    from: "DAMMERZ WHATSAPP AGENT",
                                    text: json.welcomeMessage,
                                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                                    isOwner: false,
                                  },
                                ]);
                              }
                              if (json.sent && json.mode === "live") {
                                setWhatsappSetupFeedback({
                                  type: "success",
                                  text: `Connected! Welcome message sent to ${json.savedPhone} on WhatsApp. Start chatting below or reply directly on WhatsApp!`,
                                });
                                triggerMotionConfirm("saved", "WHATSAPP CONNECTED", `Agent messaged ${json.savedPhone}`);
                              } else if (json.mode === "sandbox") {
                                setWhatsappSetupFeedback({
                                  type: "success",
                                  text: `Number connected (${json.savedPhone})! Your WhatsApp AI Agent just sent your live CRM snapshot below — start chatting & managing CRM data right now.`,
                                });
                                triggerMotionConfirm("saved", "AGENT READY", `Connected ${json.savedPhone}`);
                              } else {
                                setWhatsappSetupFeedback({
                                  type: "warning",
                                  text: `Number saved (${json.savedPhone || targetPhone}), but WhatsApp Cloud delivery returned: ${json.error || "Check WHATSAPP_TOKEN & WHATSAPP_PHONE_NUMBER_ID in server env."}`,
                                });
                              }
                            } catch {
                              setWhatsappSetupFeedback({ type: "error", text: "Unable to connect WhatsApp right now. Please try again." });
                            } finally {
                              setWhatsappSaving(false);
                            }
                          }}
                          className="px-5 py-2.5 rounded-xl bg-[#075E54] text-white text-xs font-bold hover:bg-[#064e46] active:scale-95 transition disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>{whatsappSaving ? "Connecting..." : "Connect My WhatsApp"}</span>
                        </button>
                      </div>
                    </div>

                    {whatsappSetupFeedback && (
                      <div
                        className={`p-3 rounded-xl border text-xs font-semibold ${whatsappSetupFeedback.type === "success"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : whatsappSetupFeedback.type === "warning"
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-red-50 border-red-200 text-red-800"
                          }`}
                      >
                        {whatsappSetupFeedback.text}
                      </div>
                    )}

                    <details className="pt-1 text-[11px] text-slate-500">
                      <summary className="cursor-pointer font-semibold hover:text-slate-800 select-none">
                        Tech Team Only: Meta WhatsApp Cloud Webhook ({whatsappGateway.provider === "meta" ? "Meta Live" : "Console Agent Ready"})
                      </summary>
                      <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Webhook Endpoint (HTTP POST)</span>
                          <span className="font-mono text-[11px] text-slate-800 break-all">
                            {typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "/api/whatsapp/webhook"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const fullUrl = typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "/api/whatsapp/webhook";
                            navigator.clipboard?.writeText(fullUrl);
                            showToast("Webhook URL copied!");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 shrink-0"
                        >
                          Copy Webhook URL
                        </button>
                      </div>
                    </details>
                  </div>
                )}

                <div className="grid md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-8 bg-[#EFEAE2] rounded-2xl border border-slate-300 shadow-md flex flex-col h-[calc(100dvh-260px)] min-h-[400px] max-h-[560px]">
                    <div className="bg-[#075E54] text-white p-3.5 rounded-t-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs shrink-0">
                          <Bot className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate">DAMMERZ WhatsApp AI Agent</p>
                          <p className="text-[10px] text-emerald-200 truncate">
                            Connected Number: {whatsappOwnerPhone || data.businessProfile?.phone || "Not configured yet"}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 font-bold shrink-0">
                        AI Online
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                      {whatsappLogs.map((log, idx) => (
                        <div
                          key={idx}
                          className={`flex flex-col ${log.isOwner ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[85%] p-3 rounded-xl shadow-sm ${log.isOwner
                              ? "bg-[#DCF8C6] text-slate-900 rounded-tr-none"
                              : "bg-white text-slate-900 rounded-tl-none"
                              }`}
                          >
                            <p className="whitespace-pre-line leading-relaxed">{log.text}</p>
                            <div className="text-[9px] text-slate-500 text-right mt-1">
                              {log.time} {log.isOwner && "✓✓"}
                            </div>
                          </div>
                        </div>
                      ))}
                      {isWhatsappAgentLoading && (
                        <div className="flex items-start">
                          <div className="bg-white text-slate-600 px-3.5 py-2.5 rounded-xl rounded-tl-none shadow-sm text-xs flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                            <span>WhatsApp AI Agent is checking live CRM data...</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleSendWhatsApp} className="p-3 bg-[#F0F0F0] rounded-b-2xl flex gap-2">
                      <input
                        type="text"
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        placeholder="Chat with your WhatsApp AI Agent (e.g. 'Today sales?', 'APPROVE ALL', 'Low stock items?')..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none bg-white"
                      />
                      <button
                        type="submit"
                        disabled={isWhatsappAgentLoading || !whatsappInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-[#075E54] hover:bg-[#064e46] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
                      >
                        Send
                      </button>
                    </form>
                  </div>

                  <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Quick WhatsApp Agent Prompts</h3>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setWhatsappInput("Give me today's sales, purchases & profit summary")}
                        className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
                      >
                        📊 <b>Sales &amp; Profit Summary</b>
                        <span className="block text-[11px] text-slate-500">Live revenue, purchases, and gross margin</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWhatsappInput("Which stock items are running low right now?")}
                        className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
                      >
                        📦 <b>Low Stock &amp; Inventory Check</b>
                        <span className="block text-[11px] text-slate-500">Check critical materials &amp; godown levels</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWhatsappInput("What requests are waiting for my approval?")}
                        className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
                      >
                        🔔 <b>Pending Approvals List</b>
                        <span className="block text-[11px] text-slate-500">Review queued updates with their #ID</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWhatsappInput("APPROVE ALL")}
                        className="w-full text-left p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-xs font-medium text-emerald-900 transition"
                      >
                        ⚡ <b>APPROVE ALL</b>
                        <span className="block text-[11px] text-emerald-700">Confirm all pending supervisor requests at once</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 14. AI MULTI-AGENT WORKSPACE */}
            {activeView === "ai_agents" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200 mb-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      Autonomous Multi-Agent Workspace
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-950">AI Growth & Outreach Agents</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Market Research (Google + IndiaMART) $\rightarrow$ AI Voice Calling Outreach $\rightarrow$ Meta Video Ads Generation.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                    <button
                      onClick={() => setAgentTab("research")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "research" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      1. Market Research (₹2,999+)
                    </button>
                    <button
                      onClick={() => setAgentTab("calling")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "calling" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      2. AI Caller (₹6,999+)
                    </button>
                    <button
                      onClick={() => setAgentTab("meta_ads")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "meta_ads" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      3. Meta Ads Agent (₹9,999)
                    </button>
                  </div>
                </div>

                {/* TAB 1: MARKET RESEARCH AGENT */}
                {agentTab === "research" && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                      <h2 className="text-base font-bold text-slate-950 mb-1">
                        Agent 1: Google Search & IndiaMART Lead Dossier Generator
                      </h2>
                      <p className="text-xs text-slate-500 mb-6">
                        Extracts verified high-intent contractors, commercial builders, and material demand in your region.
                      </p>

                      <div className="grid sm:grid-cols-3 gap-4 mb-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Industry / Keyword</label>
                          <input
                            type="text"
                            value={researchKeyword}
                            onChange={(e) => setResearchKeyword(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Target City / State</label>
                          <input
                            type="text"
                            value={researchCity}
                            onChange={(e) => setResearchCity(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer mb-2">
                            <input
                              type="checkbox"
                              checked={includeIndiaMart}
                              onChange={(e) => setIncludeIndiaMart(e.target.checked)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-0"
                            />
                            <span>Include IndiaMART B2B Integration</span>
                          </label>
                          <button
                            onClick={handleRunMarketResearch}
                            disabled={isResearchLoading}
                            className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {isResearchLoading ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5 animate-spin text-amber-300" />
                                <span>Scanning Google & IndiaMART...</span>
                              </>
                            ) : (
                              <>
                                <Search className="w-3.5 h-3.5" />
                                <span>Execute Market Research Agent</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                        {researchDossier ? "Generated Market Research Dossier" : "Market Research Leads"}
                      </h3>

                      {researchDossier ? (
                        <div className="space-y-4">
                          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 text-xs text-blue-900">
                            <p className="font-bold mb-1">Executive Market Summary:</p>
                            <p className="leading-relaxed">{researchDossier.marketSummary}</p>
                            <p className="font-bold mt-2">Recommended Sales Action: {researchDossier.recommendedAction}</p>
                          </div>
                          <div className="grid md:grid-cols-2 gap-4">
                            {researchDossier.highIntentLeads.map((lead, idx) => (
                              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                                      {lead.source.replace("_", " ")}
                                    </span>
                                    <span className="text-xs font-bold text-emerald-700">
                                      Lead Score: {lead.leadScore}/100
                                    </span>
                                  </div>
                                  <h4 className="font-bold text-slate-950 text-sm mt-2">{lead.companyName}</h4>
                                  <p className="text-xs text-slate-500">Contact: {lead.contactPerson} • {lead.city}</p>
                                  <p className="text-xs text-slate-700 mt-2 bg-white p-2.5 rounded-lg border border-slate-200">
                                    Requirement: {lead.estimatedRequirement}
                                  </p>
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1"><Phone className="w-3 h-3 text-slate-500" /> {lead.phone}</span>
                                  <button
                                    onClick={() => {
                                      setCallLeadName(`${lead.companyName} (${lead.contactPerson})`);
                                      setCallLeadPhone(lead.phone);
                                      setAgentTab("calling");
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition flex items-center gap-1"
                                  >
                                    <PhoneCall className="w-3 h-3" />
                                    <span>Queue in AI Caller</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                          Click &quot;Execute Market Research Agent&quot; above to discover active builders and high-intent material requirements.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 2: AI CALLING AGENT */}
                {agentTab === "calling" && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                      <h2 className="text-base font-bold text-slate-950 mb-1">
                        Agent 2: Autonomous AI Voice Outreach Agent (India Telephony)
                      </h2>
                      <p className="text-xs text-slate-500 mb-6">
                        Calls prospects discovered from research, pitches your offering in Hindi/English, answers pricing/GST questions, and scores sentiment.
                      </p>

                      <div className="grid sm:grid-cols-3 gap-4 mb-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Target Lead Name</label>
                          <input
                            type="text"
                            value={callLeadName}
                            onChange={(e) => setCallLeadName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                          <input
                            type="text"
                            value={callLeadPhone}
                            onChange={(e) => setCallLeadPhone(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <button
                            onClick={handleRunCallingAgent}
                            disabled={isCallLoading}
                            className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {isCallLoading ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                                <span>AI Calling in Progress...</span>
                              </>
                            ) : (
                              <>
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>Launch Autonomous Call</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {callResult ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="font-bold text-slate-950 text-base">
                              Call Record: {callResult.leadName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Duration: {callResult.callDurationSeconds}s • Status: Completed • India PSTN Gateway
                            </p>
                          </div>
                          <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                            Sentiment: {callResult.leadSentiment}
                          </span>
                        </div>

                        {/* Live Telephony Audio Wave Player */}
                        <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setIsCallAudioActive(!isCallAudioActive)}
                              className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 flex items-center justify-center font-bold shadow-md transition"
                            >
                              {isCallAudioActive ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                            </button>
                            <div>
                              <p className="text-xs font-bold text-slate-100 flex items-center gap-2">
                                <span>Telephony Audio Stream (Hindi/English AI Pitch)</span>
                                {isCallAudioActive && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] animate-pulse">
                                    PLAYING
                                  </span>
                                )}
                              </p>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                Prospect: {callResult.leadName} • +91 Phone Line
                              </p>
                            </div>
                          </div>

                          {/* Animated Equalizer Waveform */}
                          <div className="flex items-center gap-1 h-6">
                            {[40, 75, 100, 60, 90, 45, 80, 95, 55, 85, 30, 70].map((h, idx) => (
                              <span
                                key={idx}
                                className={`w-1 rounded-full bg-emerald-400 transition-all duration-300 ${isCallAudioActive ? "animate-pulse" : "opacity-30"
                                  }`}
                                style={{ height: isCallAudioActive ? `${h}%` : "30%" }}
                              />
                            ))}
                          </div>

                          <span className="font-mono text-xs text-slate-300 font-semibold shrink-0">
                            {isCallAudioActive ? "00:28" : "00:00"} / 01:15
                          </span>
                        </div>

                        <div className="space-y-4 text-xs">
                          <div>
                            <p className="font-bold text-slate-800 mb-1">Sales Pitch Used:</p>
                            <p className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-700">
                              {callResult.pitchScript}
                            </p>
                          </div>

                          <div>
                            <p className="font-bold text-slate-800 mb-1">Verbatim Call Dialogue Transcript:</p>
                            <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono leading-relaxed whitespace-pre-line">
                              {callResult.transcript}
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                            <div>
                              <p className="font-bold text-emerald-900">Next Action Item:</p>
                              <p className="text-emerald-800 mt-0.5">
                                {callResult.nextSteps}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                setWhatsappLogs((prev) => [
                                  ...prev,
                                  {
                                    from: "+91 98112 34567 (Owner)",
                                    text: `Sending Official Rate Card & GST Quotation to ${callResult.leadName} (${callResult.phoneNumber || callLeadPhone}): 400 Tons Fe550D TMT Steel @ ₹54,500/Ton + 18% GST. Delivery: 24 Hours.`,
                                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                                    isOwner: true,
                                  },
                                  {
                                    from: "DAMMERZ AI BOT",
                                    text: `✅ WhatsApp PDF Quotation & Test Certificate delivered to ${callResult.phoneNumber || callLeadPhone}. Lead status updated to: Quotation Sent.`,
                                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                                    isOwner: false,
                                  },
                                ]);
                                setActiveView("whatsapp");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold shadow-sm hover:bg-emerald-800 transition flex items-center gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Send WhatsApp Quotation</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                        Enter a prospect name and phone number above to simulate the autonomous AI outreach caller.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: AI META ADS AGENT */}
                {agentTab === "meta_ads" && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                      <h2 className="text-base font-bold text-slate-950 mb-1">
                        Agent 3: Autonomous Meta Ads Engine (Instagram Reels & Facebook)
                      </h2>
                      <p className="text-xs text-slate-500 mb-6">
                        Give a video/drone asset and prompt $\rightarrow$ Generates scroll-stopping hooks, high-converting copy, and audience targeting ready for Meta Graph API.
                      </p>

                      <div className="space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Video Asset / Drone Tour Title</label>
                            <input
                              type="text"
                              value={videoTitle}
                              onChange={(e) => setVideoTitle(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Ad Budget (INR)</label>
                            <input
                              type="number"
                              value={adBudget}
                              onChange={(e) => setAdBudget(Number(e.target.value))}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Creative Prompt & Target Audience Goal</label>
                          <textarea
                            rows={3}
                            value={adPrompt}
                            onChange={(e) => setAdPrompt(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>

                        <button
                          onClick={handleRunMetaAds}
                          disabled={isMetaLoading}
                          className="py-3 px-6 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {isMetaLoading ? (
                            <>
                              <Sparkles className="w-3.5 h-3.5 animate-spin" />
                              <span>Synthesizing Meta Ad Campaign...</span>
                            </>
                          ) : (
                            <>
                              <Video className="w-3.5 h-3.5" />
                              <span>Generate & Launch Instagram Ads Campaign</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {metaAdResult ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                          <div>
                            <span className="text-[10px] font-bold text-purple-700 px-2 py-0.5 rounded bg-purple-50 border border-purple-200">
                              Instagram Reels & Stories Campaign
                            </span>
                            <h3 className="font-bold text-slate-950 text-base mt-2">
                              {metaAdResult.campaignName}
                            </h3>
                          </div>
                          <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                            Active & Optimized
                          </span>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6 text-xs">
                          <div className="space-y-3">
                            <p className="font-bold text-slate-900">3-Second Video Reel Hooks (Scroll Stoppers):</p>
                            <div className="space-y-2">
                              {metaAdResult.hookOptions.map((hook, i) => (
                                <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-800">
                                  {hook}
                                </div>
                              ))}
                            </div>

                            <div className="pt-2">
                              <p className="font-bold text-slate-900 mb-1">Target Audience Parameters:</p>
                              <p className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-600">
                                {JSON.stringify(metaAdResult.targetAudience, null, 2)}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <p className="font-bold text-slate-900">Primary Ad Copy (Caption):</p>
                            <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
                              {metaAdResult.primaryAdCopy}
                            </p>

                            <div className="pt-2">
                              <p className="font-bold text-slate-900 mb-1">Meta Graph API Payload Preview:</p>
                              <div className="p-3.5 rounded-xl bg-slate-900 text-purple-300 font-mono text-[11px] overflow-x-auto">
                                {JSON.stringify(metaAdResult.metaApiPayloadPreview, null, 2)}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Live Instagram Reels & Stories Mobile Mockup */}
                        <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-950 to-indigo-950 text-white border border-purple-900/50 shadow-inner">
                          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-ping" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200">
                                Live Instagram Reels & Stories Ad Mockup
                              </h4>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                              Aspect Ratio 9:16
                            </span>
                          </div>

                          <div className="grid md:grid-cols-12 gap-6 items-center">
                            {/* Phone Mockup Frame */}
                            <div className="md:col-span-5 mx-auto w-64 bg-slate-950 rounded-3xl p-3 shadow-2xl border-2 border-slate-700">
                              <div className="relative rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 h-96 flex flex-col justify-between p-3.5 overflow-hidden">
                                {/* Top Profile Bar */}
                                <div className="flex items-center justify-between z-10">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-full bg-purple-600 flex items-center justify-center font-bold text-[10px]">
                                      DM
                                    </div>
                                    <div>
                                      <p className="text-[11px] font-bold text-white leading-none">dammerz_infra</p>
                                      <p className="text-[9px] text-slate-400 leading-none mt-0.5">Sponsored</p>
                                    </div>
                                  </div>
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-semibold">
                                    Follow
                                  </span>
                                </div>

                                {/* Center 3-Second Hook Sticker */}
                                <div className="my-auto text-center z-10">
                                  <div className="inline-block p-2.5 rounded-xl bg-purple-600/90 text-white font-black text-xs shadow-lg backdrop-blur-sm transform -rotate-1 border border-purple-400">
                                    ⚡ {metaAdResult.hookOptions[0] || "Build Faster. Save 18%."}
                                  </div>
                                </div>

                                {/* Bottom Caption & CTA */}
                                <div className="z-10 space-y-2">
                                  <p className="text-[10px] text-slate-200 line-clamp-2 leading-relaxed">
                                    {metaAdResult.primaryAdCopy}
                                  </p>
                                  <div className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-center text-[11px] font-bold shadow-md cursor-pointer flex items-center justify-center gap-1.5">
                                    <span>Send WhatsApp Message</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Campaign Target Spec Card */}
                            <div className="md:col-span-7 space-y-3 text-xs">
                              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                                <p className="text-purple-300 font-bold mb-1">Target Geographies & Audiences:</p>
                                <p className="text-slate-300 leading-relaxed">
                                  Delhi NCR, Gurugram, Noida, Bengaluru • Civil Structural Contractors, Commercial Developers, Project Directors (Age 28-60)
                                </p>
                              </div>
                              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                                <div>
                                  <p className="text-purple-300 font-bold">Daily Ad Spend:</p>
                                  <p className="text-xl font-extrabold text-white">₹{adBudget.toLocaleString("en-IN")}/day</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-purple-300 font-bold">Est. Reach:</p>
                                  <p className="text-emerald-400 font-mono font-bold">18,500 - 32,000 views</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                        Provide a video asset name and prompt above to generate complete Instagram Reels hooks and targeting copy.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ============================================================== */}
      {/* 1. PRINTABLE GST TAX INVOICE BILL MODAL */}
      {/* ============================================================== */}
      {selectedInvoiceForBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            {/* Top Toolbar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  GST Tax Invoice
                </span>
                <span className="text-xs text-slate-500">#{selectedInvoiceForBill.invoiceNumber}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `*${data.businessProfile?.companyName || "DAMMERZ CRM"} — GST Tax Invoice*\nInvoice No: ${selectedInvoiceForBill.invoiceNumber}\nClient: ${selectedInvoiceForBill.clientName}\nProject/Shop: ${selectedInvoiceForBill.siteName}\nTaxable: ₹${selectedInvoiceForBill.amount.toLocaleString("en-IN")}\nGST (18%): ₹${selectedInvoiceForBill.taxGst.toLocaleString("en-IN")}\n*Total Amount: ₹${selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}*\nStatus: ${selectedInvoiceForBill.paymentStatus.toUpperCase()} (Due: ${selectedInvoiceForBill.dueDate})`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-sm"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send on WhatsApp</span>
                </a>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => setSelectedInvoiceForBill(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Document Canvas */}
            <div className="mt-6 font-sans">
              {/* Header */}
              <div className="flex justify-between items-start pb-6 border-b border-slate-300">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-sm">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-xl tracking-tight text-slate-950">DAMMERZ INFRASTRUCTURE</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 font-medium">DAMMERZ CIVIL PROJECTS & TECHNOLOGIES PVT LTD</p>
                  <p className="text-xs text-slate-500">Corporate Tower B, Golf Course Extension, Gurugram, Haryana - 122002</p>
                  <p className="text-xs font-mono text-slate-700 mt-1">
                    <b>GSTIN:</b> 07AABCD1234F1Z5 • <b>PAN:</b> AABCD1234F • <b>State Code:</b> 07
                  </p>
                </div>
                <div className="text-right">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">TAX INVOICE</h2>
                  <p className="text-xs text-slate-500 mt-1">(Original for Recipient)</p>
                  <div className="mt-3 text-xs space-y-1">
                    <p><b>Invoice No:</b> <span className="font-mono">{selectedInvoiceForBill.invoiceNumber}</span></p>
                    <p><b>Invoice Date:</b> {new Date().toLocaleDateString("en-IN")}</p>
                    <p><b>Due Date:</b> {selectedInvoiceForBill.dueDate}</p>
                    <p>
                      <b>Status:</b>{" "}
                      <span className="capitalize font-semibold text-emerald-700">
                        {selectedInvoiceForBill.paymentStatus}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Billed To / Shipped To */}
              <div className="grid grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">Billed To (Client):</p>
                  <p className="font-bold text-slate-950 text-sm">{selectedInvoiceForBill.clientName}</p>
                  <p className="text-slate-600 mt-1">Project: {selectedInvoiceForBill.siteName}</p>
                  <p className="font-mono text-slate-600 mt-1">GSTIN: 07AAAPL8899C1Z4</p>
                  <p className="text-slate-500">State / Code: Delhi (07)</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">Project Site Location:</p>
                  <p className="font-bold text-slate-950 text-sm">{selectedInvoiceForBill.siteName}</p>
                  <p className="text-slate-600 mt-1">Civil Construction & Structural Works Package</p>
                  <p className="text-slate-500 mt-1">Delivery: Verified On-Site Measurement Sheet</p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="py-6 border-b border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-300 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="py-2.5">#</th>
                      <th className="py-2.5">Description of Service / Works</th>
                      <th className="py-2.5">HSN/SAC</th>
                      <th className="py-2.5 text-right">Taxable Value (INR)</th>
                      <th className="py-2.5 text-right">CGST (9%)</th>
                      <th className="py-2.5 text-right">SGST (9%)</th>
                      <th className="py-2.5 text-right">Total (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    <tr>
                      <td className="py-3 font-medium">1</td>
                      <td className="py-3 font-semibold text-slate-950">
                        Running Account (RA) Billing for Civil Structural Casting & Material Supply
                        <span className="block text-[11px] text-slate-500 font-normal mt-0.5">
                          As per milestone measurement book (MB) certified by Site Engineer.
                        </span>
                      </td>
                      <td className="py-3 font-mono">9954</td>
                      <td className="py-3 text-right font-medium">
                        ₹{selectedInvoiceForBill.amount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right text-slate-600">
                        ₹{Math.round(selectedInvoiceForBill.taxGst / 2).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right text-slate-600">
                        ₹{Math.round(selectedInvoiceForBill.taxGst / 2).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right font-bold text-slate-950">
                        ₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals & Bank Details */}
              <div className="grid grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
                <div>
                  <p className="font-bold text-slate-800 mb-1">Bank Payment Details (RTGS/NEFT):</p>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-700 space-y-1">
                    <p>Bank: <b>HDFC Bank Ltd</b></p>
                    <p>Account Name: <b>DAMMERZ INFRASTRUCTURE PVT LTD</b></p>
                    <p>A/C Number: <b>50200088991234</b> (Current)</p>
                    <p>IFSC Code: <b>HDFC0001234</b></p>
                    <p>Branch: Cyber City Branch, Gurugram</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Subtotal:</span>
                    <span>₹{selectedInvoiceForBill.amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (9.00%):</span>
                    <span>₹{Math.round(selectedInvoiceForBill.taxGst / 2).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST (9.00%):</span>
                    <span>₹{Math.round(selectedInvoiceForBill.taxGst / 2).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-300 font-bold text-base text-slate-950">
                    <span>Total Invoice Value:</span>
                    <span className="text-xl text-blue-700">
                      ₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer & Signatures */}
              <div className="pt-6 flex justify-between items-end text-xs text-slate-500">
                <div>
                  <p className="font-semibold text-slate-700">Terms & Conditions:</p>
                  <p className="text-[11px] mt-0.5">1. Payment to be remitted within agreed milestone terms.</p>
                  <p className="text-[11px]">2. Standard GST input tax credit available under SAC 9954.</p>
                </div>
                <div className="text-right">
                  <div className="h-12 border-b border-slate-300 w-44 ml-auto mb-2 flex items-end justify-center">
                    <span className="text-[10px] text-slate-400 italic font-mono">[Digitally Signed]</span>
                  </div>
                  <p className="font-bold text-slate-900">For DAMMERZ INFRASTRUCTURE PVT LTD</p>
                  <p className="text-[11px]">Authorized Signatory</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. PRINTABLE PURCHASE ORDER (PO) SLIP MODAL */}
      {/* ============================================================== */}
      {selectedPoForBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                  Purchase Order
                </span>
                <span className="text-xs text-slate-500">#{selectedPoForBill.poNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedPoForBill(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-6 font-sans text-xs">
              <div className="flex justify-between items-start pb-4 border-b border-slate-200">
                <div>
                  <h3 className="font-bold text-base text-slate-950">DAMMERZ INFRASTRUCTURE</h3>
                  <p className="text-slate-500">Procurement & Material Dispatch Slip</p>
                  <p className="font-mono text-slate-600 mt-1">GSTIN: 07AABCD1234F1Z5</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-sm text-slate-900">PO: {selectedPoForBill.poNumber}</p>
                  <p className="text-slate-500 mt-0.5">Date: {new Date().toLocaleDateString("en-IN")}</p>
                  <p className="text-slate-700 mt-1">Delivery: <b>{selectedPoForBill.deliveryStatus.toUpperCase()}</b></p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Vendor Details:</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPoForBill.vendorName}</p>
                  <p className="font-mono text-slate-600 mt-1">GSTIN: {selectedPoForBill.vendorGstin}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Destination Site:</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPoForBill.siteName}</p>
                  <p className="text-slate-600 mt-1">To the Attention of: Site In-Charge / Storekeeper</p>
                </div>
              </div>

              <div className="py-4 border-b border-slate-200">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2">Item Description</th>
                      <th className="py-2 text-right">Order Value (INR)</th>
                      <th className="py-2 text-right">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-3 font-semibold text-slate-900">{selectedPoForBill.itemsSummary}</td>
                      <td className="py-3 text-right font-bold text-slate-950">
                        ₹{selectedPoForBill.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right">
                        <span className="capitalize font-semibold text-blue-700">{selectedPoForBill.paymentStatus}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="pt-6 flex justify-between items-end text-slate-500">
                <p className="text-[11px]">Material to be received with physical tax invoice & test certificates.</p>
                <div className="text-right">
                  <div className="h-10 border-b border-slate-300 w-36 ml-auto mb-1"></div>
                  <p className="font-bold text-slate-900">Procurement Officer</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2B. PRINTABLE LABOR WAGE BILL / SALARY SLIP MODAL */}
      {/* ============================================================== */}
      {selectedStaffForPayslip && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  {selectedStaffForPayslip.dailyWage ? "Daily Labor Wage Bill" : "Monthly Salary Payslip"}
                </span>
                <span className="text-xs text-slate-500">ID #{selectedStaffForPayslip.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedStaffForPayslip(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-6 font-sans text-xs">
              {/* Slip Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-300">
                <div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-slate-900" />
                    <span className="font-extrabold text-lg text-slate-950">DAMMERZ INFRASTRUCTURE</span>
                  </div>
                  <p className="text-slate-600 mt-1">Labor & Staff Payroll Voucher (India Region)</p>
                  <p className="text-slate-500 font-mono text-[11px]">Site Office: {selectedStaffForPayslip.siteName}</p>
                </div>
                <div className="text-right">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedStaffForPayslip.dailyWage ? "LABOR WAGE DISBURSEMENT" : "SALARY PAYSLIP"}
                  </h3>
                  <p className="text-slate-500 mt-0.5">Pay Period: {new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })}</p>
                  <p className="font-mono text-slate-700 mt-0.5">Date: {new Date().toLocaleDateString("en-IN")}</p>
                </div>
              </div>

              {/* Employee / Worker Profile */}
              <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Beneficiary Name:</p>
                  <p className="font-bold text-slate-950 text-sm">{selectedStaffForPayslip.name}</p>
                  <p className="text-slate-600">Trade: <b>{selectedStaffForPayslip.trade}</b></p>
                  <p className="font-mono text-slate-500">Phone: {selectedStaffForPayslip.phone}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Employment Details:</p>
                  <p className="text-slate-700">Category: <b className="capitalize">{selectedStaffForPayslip.roleType.replace("_", " ")}</b></p>
                  <p className="text-slate-700">Assigned Site: <b>{selectedStaffForPayslip.siteName}</b></p>
                  <p className="text-slate-700">Attendance Status: <span className="text-emerald-700 font-bold">Present / Active</span></p>
                </div>
              </div>

              {/* Earnings & Deductions Breakdown */}
              <div className="py-4 border-b border-slate-200">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-center">Unit / Rate</th>
                      <th className="py-2 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {selectedStaffForPayslip.dailyWage ? (
                      <>
                        <tr>
                          <td className="py-2.5 font-medium">Present Working Days (Calendar)</td>
                          <td className="py-2.5 text-center">
                            {getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} Days @ ₹{selectedStaffForPayslip.dailyWage}/day
                          </td>
                          <td className="py-2.5 text-right font-semibold">
                            ₹{getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      </>
                    ) : (
                      <>
                        <tr>
                          <td className="py-2.5 font-medium">Pro-Rata Salary (Present Basis)</td>
                          <td className="py-2.5 text-center">
                            {getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} / {daysInCurrentMonth} Days (Base: ₹{(selectedStaffForPayslip.monthlySalary || 45000).toLocaleString("en-IN")})
                          </td>
                          <td className="py-2.5 text-right font-semibold">
                            ₹{getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary.toLocaleString("en-IN")}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-medium text-red-600">Less: Employee Provident Fund (PF 12% of Basic)</td>
                          <td className="py-2.5 text-center text-slate-500">Statutory PF Deduction</td>
                          <td className="py-2.5 text-right font-semibold text-red-600">
                            -₹{Math.round(getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary * 0.5 * 0.12).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Net Payable Calculation */}
              <div className="py-4 border-b border-slate-200 flex justify-between items-baseline">
                <div>
                  <p className="text-slate-500 text-[11px]">Payment Mode: <b>Direct UPI / Cash Voucher</b></p>
                  <p className="text-slate-500 text-[11px]">Calculated on Actual Present Days ({getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} Days)</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-500">Net Take-Home Disbursed:</span>
                  <p className="text-2xl font-extrabold text-emerald-700">
                    ₹{selectedStaffForPayslip.dailyWage
                      ? getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary.toLocaleString("en-IN")
                      : Math.round(
                        getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary -
                        getStaffAttendanceSummary(selectedStaffForPayslip).earnedSalary * 0.5 * 0.12
                      ).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-6 grid grid-cols-2 gap-8 text-slate-500">
                <div>
                  <div className="h-12 border-b border-slate-300 w-44 mb-1"></div>
                  <p className="font-bold text-slate-900">Worker / Employee Signature</p>
                  <p className="text-[10px]">Or Thumb Impression</p>
                </div>
                <div className="text-right">
                  <div className="h-12 border-b border-slate-300 w-44 ml-auto mb-1"></div>
                  <p className="font-bold text-slate-900">Site In-Charge / Timekeeper</p>
                  <p className="text-[10px]">DAMMERZ Projects Pvt Ltd</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2C. INDIAN CONSTRUCTION VOICE NOTE DICTATION DRAWER / MODAL */}
      {/* ============================================================== */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                  <Mic className="w-4 h-4 animate-bounce" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-sm">Site Voice Note Dictation</h3>
                  <p className="text-[11px] text-slate-500">Audio Speech-to-Text for Site Engineers</p>
                </div>
              </div>
              <button
                onClick={() => setIsVoiceModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sound Wave Animation Visualizer */}
            <div className="py-6 px-4 my-4 bg-slate-950 rounded-xl text-center text-white">
              <div className="flex items-center justify-center gap-1.5 h-12 mb-3">
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-8" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-12" />
                <span className="w-1.5 bg-emerald-400 rounded-full animate-pulse h-6" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-10" />
                <span className="w-1.5 bg-emerald-400 rounded-full animate-pulse h-11" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-7" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-9" />
              </div>
              <p className="text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Listening for Hinglish / English Construction Dictation...</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Tap any preset below or dictate your custom note.</p>
            </div>

            {/* Quick Field Presets */}
            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                One-Tap On-Site Voice Presets:
              </p>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Aaj CyberCity site pe 200 bags UltraTech cement receive hua Shree Ji Traders se challan number 4410");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Cement Inward:</b> &quot;Aaj 200 bags UltraTech cement receive hua Shree Ji Traders se challan 4410&quot;
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Received 15 tons Fe-550 TMT Steel rebar from Jindal Steel for foundation raft");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Steel Rebar Delivery:</b> &quot;Received 15 tons Fe-550 TMT Steel rebar from Jindal Steel&quot;
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Waterlogging issue at basement pit due to heavy rain, concrete pour delayed by 4 hours");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Site Blocker Log:</b> &quot;Waterlogging issue at basement pit, concrete delayed by 4 hours&quot;
              </button>
            </div>
          </div>
        </div>
      )}

      <DashboardModals
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        data={data}
        workspaceId={workspaceId}
        userRole={userRole}
        currentUser={currentUser}
        activeView={activeView}
        setActiveView={setActiveView}
        isSimpleMode={isSimpleMode}
        pendingApprovalsCount={pendingApprovalsCount}
        siteForm={siteForm}
        setSiteForm={setSiteForm}
        handleCreateSite={handleCreateSite}
        warehouseForm={warehouseForm}
        setWarehouseForm={setWarehouseForm}
        handleCreateWarehouse={handleCreateWarehouse}
        inventoryForm={inventoryForm}
        setInventoryForm={setInventoryForm}
        handleCreateInventory={handleCreateInventory}
        saleForm={saleForm}
        setSaleForm={setSaleForm}
        handleCreateSale={handleCreateSale}
        purchaseForm={purchaseForm}
        setPurchaseForm={setPurchaseForm}
        handleCreatePurchase={handleCreatePurchase}
        staffForm={staffForm}
        setStaffForm={setStaffForm}
        handleCreateStaff={handleCreateStaff}
        vendorForm={vendorForm}
        setVendorForm={setVendorForm}
        handleCreateVendor={handleCreateVendor}
        tenderForm={tenderForm}
        setTenderForm={setTenderForm}
        handleCreateTender={handleCreateTender}
        dprForm={dprForm}
        setDprForm={setDprForm}
        handleCreateDpr={handleCreateDpr}
        shopForm={shopForm}
        setShopForm={setShopForm}
        handleCreateShop={handleCreateShop}
        posForm={posForm}
        setPosForm={setPosForm}
        handleCreateShopSale={handleCreateShopSale}
        orderForm={orderForm}
        setOrderForm={setOrderForm}
        handleCreateCustomerOrder={handleCreateCustomerOrder}
        transferForm={transferForm}
        setTransferForm={setTransferForm}
        handleCreateTransfer={handleCreateTransfer}
        grnForm={grnForm}
        setGrnForm={setGrnForm}
        handleCreateGRN={handleCreateGRN}
        issueForm={issueForm}
        setIssueForm={setIssueForm}
        handleCreateIssue={handleCreateIssue}
        selectedShopBillForPrint={selectedShopBillForPrint}
        setSelectedShopBillForPrint={setSelectedShopBillForPrint}
        userForm={userForm}
        setUserForm={setUserForm}
        handleCreateUser={handleCreateUser}
        profileDraft={profileDraft}
        setProfileDraft={setProfileDraft}
        profileConfirmPassword={profileConfirmPassword}
        setProfileConfirmPassword={setProfileConfirmPassword}
        profileConfirmError={profileConfirmError}
        setProfileConfirmError={setProfileConfirmError}
        updateStateAndPersist={updateStateAndPersist}
        showToast={showToast}
        triggerMotionConfirm={triggerMotionConfirm}
        editingApprovalId={editingApprovalId}
        approvalEditForm={approvalEditForm}
        setApprovalEditForm={setApprovalEditForm}
        approvalEditError={approvalEditError}
        handleSaveApprovalEdit={handleSaveApprovalEdit}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading Dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
