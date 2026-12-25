"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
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
  Plus,
  CheckCircle2,
  X,
  AlertTriangle,
  Trash2,
  Layers,
  RotateCcw,
  ChevronRight,
  Printer,
  Download,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Eye,
  Clock,
  ArrowRight,
  Wallet,
  Warehouse,
  Truck,
  FileCheck,
  ClipboardCheck,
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
  Factory,
  Wrench,
} from "lucide-react";
import { initialMockState, sampleTemplateState, productTemplateState, MockState, UserAccount, UserRole, defaultOwnerAccount, BusinessProfile, BusinessAccountType, ShopBranchType, defaultBusinessProfile, getBranchMeta, getSaleCollectibleDue, getShopSaleCreditDue, buildStaffPaymentLedger, buildStaffThekaTracker, getNextThekaNo } from "@/lib/data/mock-db";
import { ResearchDossier } from "@/lib/agents/market-research";
import { CallSimulationResult } from "@/lib/agents/calling-agent";
import { MetaAdGenerationResult } from "@/lib/agents/meta-ads";
import type { AgenticCopilotPlan, AgenticActionItem } from "@/app/api/ai/agentic-copilot/route";
import { ModernSelect } from "@/components/ui/select";
import { SUBSCRIPTION_PLANS } from "@/lib/payu/plans";
import { PayuBillingModal } from "@/components/dashboard/PayuBillingModal";
import { applyApprovalToState, computeStockStatus } from "@/lib/crm/approvals";
import {
  exportDayBookCsv,
  exportExpensesCsv,
  exportGstr1SummaryCsv,
  exportProfitLossReportCsv,
  exportPurchasesLedgerCsv,
  exportSalesLedgerCsv,
  exportStaffPayrollCsv,
  exportStockRegisterCsv,
} from "@/lib/csv/export";
import {
  DashboardModals,
  DashboardModalKey,
  DashboardViewKey,
  StaffOnboardingSubmitOpts,
} from "@/components/dashboard/DashboardModals";
import { SalesOrdersView } from "@/components/dashboard/SalesOrdersView";
import { BillEditModal, SelectedBillForEdit } from "@/components/dashboard/BillEditModal";
import {
  appendBillPaymentToSale,
  appendBillPaymentToShopSale,
  computeBranchMetrics,
  filterBranchScopedState,
  restoreInventoryStock,
} from "@/lib/dashboard/billing-helpers";
import { EasyStockView, EasyStockMovementLog, EasyStockEditPayload } from "@/components/dashboard/EasyStockView";
import { SmallBusinessOverview } from "@/components/dashboard/SmallBusinessOverview";
import { ServiceMidOverview } from "@/components/dashboard/ServiceMidOverview";
import { MidAttendanceView } from "@/components/dashboard/MidAttendanceView";
import { MidServiceProjectsView, SiteEditPatch } from "@/components/dashboard/MidServiceProjectsView";
import { MidServiceDprView, DprEditPatch } from "@/components/dashboard/MidServiceDprView";
import { MidServiceInventoryView } from "@/components/dashboard/MidServiceInventoryView";
import { MidServiceSalesView } from "@/components/dashboard/MidServiceSalesView";
import { MidServicePurchasesView } from "@/components/dashboard/MidServicePurchasesView";
import { MidServiceTendersView, TenderUpdatePatch } from "@/components/dashboard/MidServiceTendersView";
import { MidServiceSuppliersView, VendorUpdatePatch } from "@/components/dashboard/MidServiceSuppliersView";
import { MidServiceReportsView } from "@/components/dashboard/MidServiceReportsView";
import { SimpleAndProductReportsView } from "@/components/dashboard/SimpleAndProductReportsView";
import { DashboardAnalyticsCharts } from "@/components/dashboard/DashboardAnalyticsCharts";
import { WhatsAppAgentView } from "@/components/dashboard/WhatsAppAgentView";
import { AiGrowthAgentsView } from "@/components/dashboard/AiGrowthAgentsView";
import { DashboardPrintModals } from "@/components/dashboard/DashboardPrintModals";
import {
  TeamLoginsView,
  SiteAiChatView,
  StaffOnboardingUpdatePatch,
  UserAccountUpdatePatch,
} from "@/components/dashboard/TeamLoginsAndChatView";

function DashboardContent() {
  const searchParams = useSearchParams();
  const paymentSuccess = searchParams.get("payment") === "success";
  const tierParam = searchParams.get("tier");
  const txnIdParam = searchParams.get("txnid");
  const authErrorParam = searchParams.get("auth_error");
  const authEmailParam = searchParams.get("email");
  const authModeParam = searchParams.get("auth_mode");
  const googleTokenParam = searchParams.get("google_token") || "";
  const authNameParam = searchParams.get("name") || "";

  // CRM State with Multi-Business Workspace & LocalStorage Persistence
  const [workspaceId, setWorkspaceId] = useState<string>("default");
  const [data, setData] = useState<MockState>(initialMockState);
  const dataRef = React.useRef<MockState>(initialMockState);
  const [isLoaded, setIsLoaded] = useState(false);

  // Authentication & Business Registration State
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authMethod, setAuthMethod] = useState<"password" | "google" | "payu">("password");
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [googleSignupToken, setGoogleSignupToken] = useState("");
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [payuBillingOpen, setPayuBillingOpen] = useState(false);
  const [regForm, setRegForm] = useState({
    companyName: "",
    ownerName: "",
    email: "",
    password: "",
    phone: "",
    city: "",
    gstin: "",
    accountType: "product_based" as BusinessAccountType,
    businessSize: "small_local" as "small_local" | "mid_enterprise",
  });
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    if (authModeParam === "register" && googleTokenParam && authEmailParam) {
      setAuthTab("register");
      setGoogleSignupToken(googleTokenParam);
      setRegForm((prev) => ({
        ...prev,
        email: authEmailParam,
        ownerName: prev.ownerName || authNameParam || authEmailParam.split("@")[0] || "",
      }));
      setLoginError("");
    }
  }, [authModeParam, googleTokenParam, authEmailParam, authNameParam]);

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
          const initialHydrated: MockState = {
            ...initialMockState,
            ...parsed,
            users: parsed.users && parsed.users.length > 0 ? parsed.users : [defaultOwnerAccount],
            businessProfile: savedProfile || parsed.businessProfile || defaultBusinessProfile,
          };
          dataRef.current = initialHydrated;
          setData(initialHydrated);
        } else if (savedProfile) {
          const updatedInit = { ...dataRef.current, businessProfile: savedProfile };
          dataRef.current = updatedInit;
          setData(updatedInit);
        }

        // Hydrate multi-device state from Neon PostgreSQL & verify HTTP-only session cookie
        const [dbRes, sessionRes] = await Promise.allSettled([
          fetch(`/api/crm/state?workspace=${encodeURIComponent(activeWs)}`, { cache: "no-store", credentials: "include" }),
          fetch("/api/auth/session", { cache: "no-store", credentials: "include" }),
        ]);

        let resolvedWs = activeWs;
        if (!cancelled && sessionRes.status === "fulfilled" && sessionRes.value.ok) {
          const sessionJson = await sessionRes.value.json();
          if (sessionJson.authenticated && sessionJson.user) {
            setCurrentUser(sessionJson.user);
            setAuthMethod(sessionJson.authMethod || "password");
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
          } else {
            // Session cookie missing/expired/disabled — ensure no ghost login persists
            setCurrentUser(null);
            try {
              localStorage.removeItem("dammerz_current_user");
            } catch { }
          }
        } else if (!cancelled) {
          // Offline network fallback only if /api/auth/session could not be reached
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
        }

        let finalDbJson =
          dbRes.status === "fulfilled" && dbRes.value.ok ? await dbRes.value.json() : null;

        if (resolvedWs !== activeWs) {
          try {
            const wsRes = await fetch(`/api/crm/state?workspace=${encodeURIComponent(resolvedWs)}`, {
              cache: "no-store",
              credentials: "include",
            });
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
          dataRef.current = merged;
          setData(merged);
          try {
            localStorage.setItem("dammerz_crm_state", JSON.stringify(merged));
            localStorage.setItem("dammerz_business_profile", JSON.stringify(merged.businessProfile));
            sessionStorage.removeItem("dammerz_pending_checkout_profile");
            sessionStorage.removeItem("dammerz_pending_checkout_txnid");
          } catch { }
        } else if (!cancelled && paymentSuccess) {
          try {
            const pendingRaw = sessionStorage.getItem("dammerz_pending_checkout_profile");
            if (pendingRaw) {
              const pendingProfile = JSON.parse(pendingRaw) as BusinessProfile;
              const updatedProf = { ...pendingProfile, paymentStatus: "active" as const, onboardingCompleted: true };
              const nextState = { ...dataRef.current, businessProfile: updatedProf };
              dataRef.current = nextState;
              setData(nextState);
              localStorage.setItem("dammerz_business_profile", JSON.stringify(updatedProf));
              localStorage.setItem("dammerz_crm_state", JSON.stringify(nextState));
              if (resolvedWs) localStorage.setItem("dammerz_workspace_id", resolvedWs);
              sessionStorage.removeItem("dammerz_pending_checkout_profile");
              sessionStorage.removeItem("dammerz_pending_checkout_txnid");
            }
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
    const next = updater(dataRef.current);
    dataRef.current = next;
    setData(next);
    try {
      localStorage.setItem("dammerz_crm_state", JSON.stringify(next));
      if (next.businessProfile) {
        localStorage.setItem("dammerz_business_profile", JSON.stringify(next.businessProfile));
      }
    } catch (e) {
      console.error("Failed to persist state", e);
    }
    // Multi-device PostgreSQL sync outside React state updater (StrictMode safe)
    fetch("/api/crm/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ workspaceId: activeWs, state: next }),
    }).catch((err) => console.warn("Background DB sync skipped:", err));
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
        const wsRes = await fetch(`/api/crm/state?workspace=${encodeURIComponent(nextWs)}`, {
          cache: "no-store",
          credentials: "include",
        });
        if (wsRes.ok) {
          const wsJson = await wsRes.json();
          if (wsJson.syncedFromDb && wsJson.state) {
            const merged = { ...initialMockState, ...wsJson.state };
            dataRef.current = merged;
            setData(merged);
            localStorage.setItem("dammerz_crm_state", JSON.stringify(merged));
            localStorage.setItem("dammerz_business_profile", JSON.stringify(merged.businessProfile));
          }
        }
      } catch { }

      setAuthMethod("password");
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
    if (!regForm.companyName.trim() || !regForm.ownerName.trim() || !regForm.email.trim()) {
      setLoginError("Please fill Business Name, Owner Name, and Email.");
      return;
    }
    if (!googleSignupToken && (!regForm.password || regForm.password.length < 4)) {
      setLoginError("Please create a password (minimum 4 characters) or Continue with Google.");
      return;
    }
    setRegLoading(true);
    try {
      const cleanPhone = regForm.phone.trim();
      const regRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          companyName: regForm.companyName.trim(),
          ownerName: regForm.ownerName.trim(),
          email: regForm.email.trim().toLowerCase(),
          password: regForm.password,
          phone: cleanPhone,
          city: regForm.city.trim(),
          gstin: regForm.gstin.trim(),
          accountType: regForm.accountType,
          businessSize: regForm.businessSize,
          googleSignupToken: googleSignupToken || undefined,
        }),
      });
      const regJson = await regRes.json();
      if (!regRes.ok || !regJson.success) {
        setLoginError(regJson.error || "Could not register business workspace. Please try again.");
        return;
      }

      const newWsId: string = regJson.workspaceId;
      const newState: MockState = regJson.state;

      setWorkspaceId(newWsId);
      dataRef.current = newState;
      setData(newState);
      if (cleanPhone) setWhatsappOwnerPhone(cleanPhone);
      try {
        localStorage.setItem("dammerz_workspace_id", newWsId);
        localStorage.setItem("dammerz_crm_state", JSON.stringify(newState));
        localStorage.setItem("dammerz_business_profile", JSON.stringify(newState.businessProfile));
        localStorage.setItem("dammerz_current_user", JSON.stringify(regJson.user));
      } catch { }

      if (cleanPhone && cleanPhone.replace(/\D/g, "").length >= 10) {
        fetch("/api/whatsapp/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            phone: cleanPhone,
            sendTest: true,
            workspaceId: newWsId,
            companyName: newState.businessProfile.companyName,
          }),
        }).catch(() => { });
      }

      setAuthMethod(googleSignupToken ? "google" : "password");
      setGoogleSignupToken("");
      setCurrentUser(regJson.user);
      setActiveView(cleanPhone ? "whatsapp" : "overview");
    } catch {
      setLoginError("Registration failed. Please check your connection and try again.");
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = async () => {
    setCurrentUser(null);
    setAuthMethod("password");
    setLoginUsername("");
    setLoginPassword("");
    setLoginError("");
    setWhatsappOwnerPhone("");
    setWhatsappPhoneEdited(false);
    setWhatsappSetupFeedback(null);
    setSelectedInvoiceForBill(null);
    setSelectedPoForBill(null);
    setSelectedStaffForPayslip(null);
    setSelectedShopBillForPrint(null);
    setResearchDossier(null);
    setCallResult(null);
    setMetaAdResult(null);
    setMobileMenuOpen(false);
    try {
      localStorage.removeItem("dammerz_current_user");
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch { }
    setActiveView("overview");
  };

  const [demoDataLoadedSession, setDemoDataLoadedSession] = useState(false);
  const hasDemoData =
    demoDataLoadedSession ||
    data.sites.some((st) => st.id === 1 && st.code === "SITE-DEL-01") ||
    (data.shops || []).some((sh) => sh.id === 1 && sh.code === "SHP-GUR-01");

  const handleClearAllData = () => {
    if (currentUser?.role !== "owner") {
      alert("Restricted: Only the Owner can clear company data.");
      return;
    }
    if (confirm("Are you sure you want to clear all data? This will reset all sites, sales, inventory, and logs to empty.")) {
      setDemoDataLoadedSession(false);
      updateStateAndPersist((prev) => ({
        ...initialMockState,
        users: prev.users?.filter((u) => u.role === "owner").length
          ? prev.users.filter((u) => u.role === "owner")
          : [defaultOwnerAccount],
        businessProfile: prev.businessProfile || initialMockState.businessProfile,
      }));
      showToast("All demo/workspace records cleared.");
    }
  };

  const handleLoadSampleTemplate = () => {
    if (currentUser?.role !== "owner") {
      alert("Restricted: Only the Owner can load demo data.");
      return;
    }
    const isProduct = data.businessProfile?.accountType === "product_based";
    const template = isProduct ? productTemplateState : sampleTemplateState;
    updateStateAndPersist((prev) => ({
      ...template,
      users: prev.users && prev.users.length > 0 ? prev.users : template.users,
      businessProfile: {
        ...template.businessProfile,
        ...prev.businessProfile,
        companyName: prev.businessProfile?.companyName || template.businessProfile.companyName,
        gstin: prev.businessProfile?.gstin || template.businessProfile.gstin,
        accountType: prev.businessProfile?.accountType || template.businessProfile.accountType,
        onboardingCompleted: true,
      },
    }));
    setDemoDataLoadedSession(true);
    showToast(
      isProduct
        ? "Demo Shop, Orders, Warehouse & Stock data loaded!"
        : "Demo Sites, Tenders, DPR, Stock & Billing data loaded!"
    );
    triggerMotionConfirm(
      "saved",
      "DEMO DATA LOADED",
      isProduct
        ? "Sample shops, warehouses, orders, POS & stock ready to explore"
        : "Sample sites, warehouses, DPRs, tenders & billing ready to explore"
    );
  };

  const [activeView, setActiveView] = useState<DashboardViewKey>("overview");
  const mainScrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [activeView]);

  // Selected site filter & warehouse location filter
  const [selectedSiteFilter, setSelectedSiteFilter] = useState<number | "all">("all");
  const [selectedWarehouseFilter, setSelectedWarehouseFilter] = useState<number | "all">("all");
  const [selectedShopFilter, setSelectedShopFilter] = useState<number | "all">("all");

  // Inventory & Sales Sub-Tab State
  const [inventoryTab, setInventoryTab] = useState<"stock" | "warehouses" | "transfers" | "grn" | "issues">("stock");
  const [salesTab, setSalesTab] = useState<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">("all");
  const [selectedPoForPayId, setSelectedPoForPayId] = useState<number | null>(null);
  const [selectedCustomerForPay, setSelectedCustomerForPay] = useState<{
    name: string;
    phone?: string;
    dueAmount?: number;
  } | null>(null);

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

  // Form States for Shops, Branches & Manufacturing Units
  const [shopForm, setShopForm] = useState({
    editingId: null as number | null,
    name: "",
    code: "",
    branchType: "retail_shop" as ShopBranchType,
    location: "",
    city: "",
    managerName: "",
    phone: "",
    monthlyTurnover: "",
  });

  const [posForm, setPosForm] = useState({
    shopId: "",
    customerName: "",
    customerBusinessName: "",
    customerPhone: "",
    customerAddress: "",
    customerGstin: "",
    gstRatePct: "",
    inventoryItemId: "",
    quantity: "",
    itemsSummary: "",
    paymentMode: "UPI" as "UPI" | "CASH" | "CARD" | "CREDIT" | "PARTIAL",
    paidAmount: "",
    partialMode: "CASH" as "CASH" | "UPI" | "CARD",
    partialPaidDate: "",
    date: "",
    totalAmount: "",
  });

  const [orderForm, setOrderForm] = useState({
    shopId: "",
    customerName: "",
    customerBusinessName: "",
    customerPhone: "",
    customerGstin: "",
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
  const [tdsForm, setTdsForm] = useState({
    section: "194C" as "194C" | "194J" | "194I",
    partyName: "",
    pan: "",
    billAmount: "",
    tdsRatePct: "2",
  });
  const [showTdsAddForm, setShowTdsAddForm] = useState(false);
  const [showVoucherAddForm, setShowVoucherAddForm] = useState(false);

  // Invoice Bill & PO Bill Viewer State
  const [selectedInvoiceForBill, setSelectedInvoiceForBill] = useState<MockState["sales"][0] | null>(null);
  const [selectedBillForEdit, setSelectedBillForEdit] = useState<SelectedBillForEdit>(null);
  const [selectedPoForBill, setSelectedPoForBill] = useState<MockState["purchases"][0] | null>(null);
  const [selectedStaffForPayslip, setSelectedStaffForPayslip] = useState<MockState["staff"][0] | null>(null);
  const [staffAdvOpenId, setStaffAdvOpenId] = useState<number | null>(null);
  const [staffAdvInput, setStaffAdvInput] = useState("");
  const [staffOtOpenId, setStaffOtOpenId] = useState<number | null>(null);
  const [staffThekaOpenId, setStaffThekaOpenId] = useState<number | null>(null);
  const [staffThekaDescInput, setStaffThekaDescInput] = useState("");
  const [staffThekaAmtInput, setStaffThekaAmtInput] = useState("");
  const [staffThekaDate, setStaffThekaDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [staffOtInput, setStaffOtInput] = useState("");
  const [staffPayOpenId, setStaffPayOpenId] = useState<number | null>(null);
  const [staffPayType, setStaffPayType] = useState<"salary" | "kharch" | "overtime">("salary");
  const [staffPayMode, setStaffPayMode] = useState<"CASH" | "UPI" | "BANK">("CASH");
  const [staffPayAmount, setStaffPayAmount] = useState("");
  const [staffPayNote, setStaffPayNote] = useState("");
  const [staffPayDate, setStaffPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [staffPayThekaId, setStaffPayThekaId] = useState<string>("");
  const [showQuickStaffPay, setShowQuickStaffPay] = useState(false);
  const [quickPayStaffId, setQuickPayStaffId] = useState<string>("");
  const [quickPayType, setQuickPayType] = useState<"salary" | "kharch" | "overtime">("kharch");
  const [quickPayMode, setQuickPayMode] = useState<"CASH" | "UPI" | "BANK">("CASH");
  const [quickPayAmount, setQuickPayAmount] = useState("");
  const [quickPayNote, setQuickPayNote] = useState("");
  const [quickPayDate, setQuickPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [quickPayThekaId, setQuickPayThekaId] = useState<string>("");
  const [quickHistoryThekaFilter, setQuickHistoryThekaFilter] = useState<string>("all");
  const [varSiteId, setVarSiteId] = useState("");
  const [varKind, setVarKind] = useState<"extra_work" | "snag_task">("extra_work");
  const [varTitle, setVarTitle] = useState("");
  const [varAmount, setVarAmount] = useState("");

  // Site Staff AI Chatbot & Owner WhatsApp Setup State
  const [chatSiteId, setChatSiteId] = useState<string>("");
  const [whatsappSyncToPhone, setWhatsappSyncToPhone] = useState(true);
  const [isWhatsappAgentLoading, setIsWhatsappAgentLoading] = useState(false);
  const [whatsappOwnerPhone, setWhatsappOwnerPhone] = useState<string>("");
  const [whatsappPhoneEdited, setWhatsappPhoneEdited] = useState(false);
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
  const [inventoryMode, setInventoryMode] = useState<"auto" | "easy" | "warehouse">("auto");
  const [easyStockLogs, setEasyStockLogs] = useState<EasyStockMovementLog[]>([]);

  useEffect(() => {
    if (data.businessProfile?.businessSize === "small_local") {
      setSalesTab("all");
    } else if (data.businessProfile?.accountType === "product_based") {
      setSalesTab("orders");
    } else if (data.businessProfile?.accountType === "service_based") {
      setSalesTab("invoices");
    }
  }, [data.businessProfile?.accountType, data.businessProfile?.businessSize]);

  useEffect(() => {
    if (activeView !== "whatsapp") return;
    let cancelled = false;
    fetch(`/api/whatsapp/setup?workspace=${encodeURIComponent(workspaceId)}`, {
      cache: "no-store",
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!cancelled && info) {
          setWhatsappGateway({
            provider: info.provider || "sandbox",
            verifyToken: info.verifyToken || "dammerz_secure_webhook_verify_token",
          });
          if (info.savedOwnerPhone && !whatsappOwnerPhone && !whatsappPhoneEdited) {
            setWhatsappOwnerPhone(info.savedOwnerPhone);
          }
        }
      })
      .catch(() => { });

    // Keep dashboard synced with live CRM operations triggered from real WhatsApp phone
    const syncTimer = setInterval(() => {
      fetch(`/api/crm/state?workspace=${encodeURIComponent(workspaceId)}`, {
        cache: "no-store",
        credentials: "include",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((dbJson) => {
          if (!cancelled && dbJson?.syncedFromDb && dbJson?.state) {
            const merged = {
              ...dataRef.current,
              ...dbJson.state,
              users: dbJson.state.users?.length ? dbJson.state.users : dataRef.current.users,
            };
            dataRef.current = merged;
            setData(merged);
          }
        })
        .catch(() => { });
    }, 12000);

    return () => {
      cancelled = true;
      clearInterval(syncTimer);
    };
  }, [activeView, workspaceId]);

  const todayIsoDate = new Date().toISOString().split("T")[0];
  const currentYearMonth = todayIsoDate.slice(0, 7);
  const daysInCurrentMonth = new Date(
    Number(todayIsoDate.slice(0, 4)),
    Number(todayIsoDate.slice(5, 7)),
    0
  ).getDate();
  const currentDayOfMonth = Number(todayIsoDate.slice(8, 10));

  const getStaffDayStatusForDate = (
    st: MockState["staff"][0],
    dateKey: string
  ): "present" | "half_day" | "absent" | "unmarked" | "future" => {
    if (st.attendanceLog && st.attendanceLog[dateKey]) {
      return st.attendanceLog[dateKey];
    }
    if (dateKey > todayIsoDate) {
      return "future";
    }
    return "unmarked";
  };

  const getStaffDayStatus = (
    st: MockState["staff"][0],
    dayNum: number,
    yearMonth = currentYearMonth
  ): "present" | "half_day" | "absent" | "unmarked" | "future" => {
    const dateKey = `${yearMonth}-${String(dayNum).padStart(2, "0")}`;
    return getStaffDayStatusForDate(st, dateKey);
  };

  const getStaffAttendanceSummary = (st: MockState["staff"][0], yearMonth = currentYearMonth) => {
    const [yrStr, moStr] = yearMonth.split("-");
    const daysInMonth = new Date(Number(yrStr) || 2026, Number(moStr) || 12, 0).getDate();
    let present = 0;
    let half = 0;
    let absent = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const status = getStaffDayStatus(st, d, yearMonth);
      if (status === "present") present += 1;
      else if (status === "half_day") half += 1;
      else if (status === "absent") absent += 1;
    }
    const effectiveDays = present + half * 0.5;
    const isTheka = isSimpleMode && st.salaryType === "theka";
    const thekaEntriesTotal = (st.thekaEntries || []).reduce((acc, entry) => acc + (entry.amount || 0), 0);
    const baseEarned = isTheka
      ? (st.thekaAmount || 0) + thekaEntriesTotal
      : st.dailyWage
        ? Math.round(effectiveDays * st.dailyWage)
        : Math.round(((st.monthlySalary || 0) / daysInMonth) * effectiveDays);
    const overtimePay = st.overtimePay || 0;
    const earnedSalary = baseEarned + overtimePay;
    const pfDeduction = isTheka || st.dailyWage ? 0 : Math.round(earnedSalary * 0.5 * 0.12);
    const advancePaid = st.advancePaid || 0;
    const netPayable = Math.max(0, earnedSalary - pfDeduction - advancePaid);
    const salaryPaid = st.salaryPaid || 0;
    const rawBalance = earnedSalary - pfDeduction - advancePaid - salaryPaid;
    const balanceDue = Math.max(0, rawBalance);
    const advanceRecoveryDue = Math.max(0, -rawBalance);
    return {
      present,
      half,
      absent,
      effectiveDays,
      daysInMonth,
      baseEarned,
      overtimePay,
      earnedSalary,
      pfDeduction,
      advancePaid,
      netPayable,
      salaryPaid,
      balanceDue,
      advanceRecoveryDue,
    };
  };

  /** Unified live cost and billing calculation for a project site. */
  const getSiteFinancials = (site: MockState["sites"][number]) => {
    const sitePurchasesInr = data.purchases
      .filter((p) => p.siteId === site.id || p.siteName === site.name)
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const siteWagesInr = data.staff
      .filter((st) => st.siteId === site.id || st.siteName === site.name)
      .reduce((acc, st) => acc + getStaffAttendanceSummary(st).earnedSalary, 0);
    const siteExpensesInr = (data.expenses || [])
      .filter((ex) => ex.branchName === site.name)
      .reduce((acc, ex) => acc + ex.amount, 0);
    const siteBilledInr = data.sales
      .filter((s) => s.siteId === site.id || s.siteName === site.name)
      .reduce((acc, s) => acc + s.totalAmount, 0);
    const liveSpentInr = Math.max(site.spent || 0, sitePurchasesInr + siteWagesInr + siteExpensesInr);
    const netMarginInr = siteBilledInr - liveSpentInr;
    return {
      sitePurchasesInr,
      siteWagesInr,
      siteExpensesInr,
      siteBilledInr,
      liveSpentInr,
      netMarginInr,
    };
  };

  const handleSetStaffAttendance = (
    staffId: number,
    dateKey: string,
    status: "present" | "half_day" | "absent" | "unmarked"
  ) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const nextLog = { ...(st.attendanceLog || {}) };
        if (status === "unmarked") {
          delete nextLog[dateKey];
        } else {
          nextLog[dateKey] = status;
        }
        return {
          ...st,
          attendanceToday: dateKey === todayIsoDate ? status : nextLog[todayIsoDate] || "unmarked",
          attendanceLog: nextLog,
        };
      }),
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
  const isEasyStockActive = inventoryMode === "easy" || (inventoryMode === "auto" && isSimpleMode);

  // Adaptive Branch / Unit Classification (Retail Shops, Showrooms, Manufacturing Units, Workshops, Depots)
  const productBranches = data.shops || [];
  const mfgBranchCount = productBranches.filter(
    (b) => b.branchType === "manufacturing_unit" || b.branchType === "workshop_assembly"
  ).length;
  const depotBranchCount = productBranches.filter((b) => b.branchType === "wholesale_depot").length;
  const showroomBranchCount = productBranches.filter((b) => b.branchType === "showroom").length;
  const shopBranchCount = productBranches.length - mfgBranchCount - depotBranchCount - showroomBranchCount;
  const hasMfgBranch = mfgBranchCount > 0;
  const isMfgFocused =
    data.businessProfile?.businessSubType === "manufacturing" ||
    (hasMfgBranch && shopBranchCount === 0 && showroomBranchCount === 0 && depotBranchCount === 0);
  const branchSectionLabel = isMfgFocused
    ? "Plants, Units & Dispatch"
    : hasMfgBranch || depotBranchCount > 0
      ? "Branches, Units & POS"
      : "Shops & Retail POS";
  const branchUnitCountTitle =
    productBranches.length === 0
      ? "0 Units"
      : mfgBranchCount === productBranches.length
        ? `${productBranches.length} ${productBranches.length === 1 ? "Plant / Unit" : "Plants & Units"}`
        : depotBranchCount === productBranches.length
          ? `${productBranches.length} ${productBranches.length === 1 ? "Depot" : "Depots"}`
          : showroomBranchCount === productBranches.length
            ? `${productBranches.length} ${productBranches.length === 1 ? "Showroom" : "Showrooms"}`
            : shopBranchCount === productBranches.length && !isMfgFocused
              ? `${productBranches.length} ${productBranches.length === 1 ? "Retail Shop" : "Retail Shops"}`
              : `${productBranches.length} ${productBranches.length === 1 ? "Active Unit" : "Active Units"}`;
  const branchBreakdownSummary = [
    mfgBranchCount > 0 ? `${mfgBranchCount} Factory/Unit` : "",
    depotBranchCount > 0 ? `${depotBranchCount} Depot` : "",
    showroomBranchCount > 0 ? `${showroomBranchCount} Showroom` : "",
    shopBranchCount > 0 ? `${shopBranchCount} Shop` : "",
  ]
    .filter(Boolean)
    .join(" • ") || "Retail, Factories, Workshops & Depots";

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
      staff: prev.staff.map((st) =>
        st.name.trim().toLowerCase() === newUser.name.toLowerCase()
          ? {
            ...st,
            linkedUserId: newUser.id,
            onboardingChecklist: {
              idVerified: Boolean(st.onboardingChecklist?.idVerified || st.idProofLast4),
              bankKycAdded: Boolean(st.onboardingChecklist?.bankKycAdded || st.bankAccount || st.panNumber),
              siteInductionDone: Boolean(st.onboardingChecklist?.siteInductionDone),
              safetyGearIssued: Boolean(st.onboardingChecklist?.safetyGearIssued),
              crmLoginGranted: true,
            },
          }
          : st
      ),
    }));
    setUserForm({ name: "", username: "", password: "", role: "supervisor", assignedSite: "", phone: "" });
    setModalOpen("none");
    showToast(`Portal login created for ${newUser.name} (${newUser.username})!`);
  };

  const handleUpdateUserAccount = (userId: number, patch: UserAccountUpdatePatch) => {
    if (currentUser?.role !== "owner") return;
    const cleanName = patch.name.trim();
    if (!cleanName) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      users: (prev.users || []).map((u) =>
        u.id === userId
          ? {
            ...u,
            name: cleanName,
            role: patch.role,
            assignedSite: patch.assignedSite.trim() || u.assignedSite,
            phone: patch.phone.trim() || u.phone,
            ...(patch.password && patch.password.trim() ? { password: patch.password.trim() } : {}),
          }
          : u
      ),
    }));
    showToast(`Updated portal access for ${cleanName}.`);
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

  // Live Telephony Call Simulation
  const [isCallAudioActive, setIsCallAudioActive] = useState(false);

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
    clientBusinessName: "",
    clientPhone: "",
    clientAddress: "",
    clientGstin: "",
    itemsSummary: "",
    gstRatePct: "",
    amount: "",
    paymentStatus: "unpaid" as "paid" | "partial" | "unpaid",
    paidAmount: "",
    partialMode: "CASH" as "CASH" | "UPI" | "CARD",
    partialPaidDate: "",
    billDate: "",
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
    salaryType: "daily_wage" as "daily_wage" | "monthly" | "theka",
    trade: "Mason",
    phone: "",
    dailyWage: "",
    monthlySalary: "",
    thekaTitle: "",
    thekaAmount: "",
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
      text: "📊 Connect your WhatsApp number above to receive your live Business Management Application welcome message & manage sales, stock, attendance, and approvals from WhatsApp.",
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
  const callRequirement = "400 Tons Fe550D TMT Steel and RMC supply";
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
  const handleApprovalAction = async (
    id: number,
    action: "approve" | "reject",
    overrideItem?: MockState["approvalQueue"][0]
  ): Promise<boolean> => {
    if (currentUser?.role !== "owner") {
      alert("Access Denied: Only the Owner can approve or reject requests.");
      return false;
    }
    try {
      const itemToApprove = overrideItem || dataRef.current.approvalQueue.find((q) => q.id === id);
      if (!itemToApprove) return false;

      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ approvalId: id, action, workspaceId }),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        showToast(result.error || "Failed to process approval.");
        return false;
      }

      updateStateAndPersist((prev) => applyApprovalToState(prev, id, action, overrideItem));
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
      return true;
    } catch (err) {
      console.error(err);
      showToast("Network error processing approval.");
      return false;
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
      totalAmount: d.totalAmount !== undefined ? String(d.totalAmount) : d.amount !== undefined ? String(d.amount) : "",
      partyName: String(d.staffName || d.clientName || d.vendorName || ""),
    });
    setApprovalEditError("");
    setModalOpen("edit_approval");
  };

  const handleSaveApprovalEdit = async (andApprove = false) => {
    if (currentUser?.role !== "owner" || !editingApprovalId) return;

    const targetId = editingApprovalId;
    const existingItem = dataRef.current.approvalQueue.find((q) => q.id === targetId);
    if (!existingItem) return;

    const nextDetails: Record<string, unknown> = { ...(existingItem.details || {}) };
    if (approvalEditForm.item.trim()) nextDetails.item = approvalEditForm.item.trim();
    if (approvalEditForm.quantity.trim()) {
      const numQty = Number(approvalEditForm.quantity);
      if (existingItem.entityType === "attendance") nextDetails.presentCount = numQty;
      else nextDetails.quantity = numQty;
    }
    if (approvalEditForm.totalAmount.trim()) {
      const amtVal = Number(approvalEditForm.totalAmount);
      nextDetails.totalAmount = amtVal;
      if (existingItem.entityType === "staff_payment") nextDetails.amount = amtVal;
    }
    if (approvalEditForm.partyName.trim()) {
      if (existingItem.entityType === "attendance" || existingItem.entityType === "staff_payment") nextDetails.staffName = approvalEditForm.partyName.trim();
      else if (existingItem.entityType === "sales") nextDetails.clientName = approvalEditForm.partyName.trim();
      else nextDetails.vendorName = approvalEditForm.partyName.trim();
    }
    const updatedItem: MockState["approvalQueue"][0] = {
      ...existingItem,
      summary: approvalEditForm.summary.trim() || existingItem.summary,
      siteName: approvalEditForm.siteName.trim() || existingItem.siteName,
      details: nextDetails,
    };

    updateStateAndPersist((prev) => ({
      ...prev,
      approvalQueue: prev.approvalQueue.map((q) => (q.id === targetId ? updatedItem : q)),
    }));
    setModalOpen("none");
    setEditingApprovalId(null);

    if (andApprove) {
      await handleApprovalAction(targetId, "approve", updatedItem);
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

      const byLinesOrSemi = userText
        .split(/[\n;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const clauses: string[] = [];
      for (const chunk of byLinesOrSemi) {
        const parts = chunk
          .split(
            /\s+(?:and|&|aur)\s+(?=(?:mark|add|receive|received|inward|outward|issue|issued|used|deduct|sold|sale|bill|purchase|bought|expense|spent|pay|paid|salary|advance|kharch|kharchi|present|absent|half|set|update|log)\b)/i
          )
          .map((s) => s.trim())
          .filter(Boolean);
        clauses.push(...(parts.length > 0 ? parts : [chunk]));
      }
      const commandClauses = clauses.length > 0 ? clauses : [userText];
      const staffNames = data.staff.map((s) => s.name).filter(Boolean).slice(0, 50);
      const inventoryNames = data.inventory.map((i) => i.name).filter(Boolean).slice(0, 50);

      let presCount = 0;
      let halfCount = 0;
      let absCount = 0;
      let unmCount = 0;
      const staffSummaryList = data.staff.slice(0, 20).map((s) => {
        const st = getStaffDayStatusForDate(s, todayIsoDate);
        if (st === "present") presCount += 1;
        else if (st === "half_day") halfCount += 1;
        else if (st === "absent") absCount += 1;
        else unmCount += 1;
        return `${s.name} (${st})`;
      });
      const summaryContext = {
        totalSalesInr:
          (data.sales || []).reduce((acc, s) => acc + (s.totalAmount || 0), 0) +
          (data.shopSales || []).reduce((acc, s) => acc + (s.totalAmount || 0), 0),
        totalPurchasesInr: (data.purchases || []).reduce((acc, p) => acc + (p.totalAmount || 0), 0),
        totalExpensesInr: (data.expenses || []).reduce((acc, e) => acc + (e.amount || 0), 0),
        attendanceSummary: `${presCount} Present, ${halfCount} Half Day, ${absCount} Absent, ${unmCount} Unmarked (Total ${data.staff.length})`,
        staffSummaryList,
        inventorySummaryList: data.inventory.slice(0, 15).map((i) => `${i.name} (${i.currentStock} ${i.unit})`),
        lowStockNames: data.inventory
          .filter((i) => i.currentStock <= i.minThreshold)
          .map((i) => `${i.name} (${i.currentStock} ${i.unit})`),
        pendingCount: data.approvalQueue.filter((q) => q.status === "pending").length,
        recentUpdates: [
          ...(data.dailyReports || []).slice(0, 3).map((r) => `${r.siteName}: ${r.workCompleted}`),
          ...(data.approvalQueue || []).slice(0, 3).map((q) => `${q.summary} [${q.status}]`),
        ]
          .filter(Boolean)
          .slice(0, 5),
      };

      const collectedItems: MockState["approvalQueue"] = [];
      const collectedReplies: string[] = [];
      let lastResult: {
        success?: boolean;
        error?: string;
        isSummary?: boolean;
        aiResponse?: string;
        queuedItem?: MockState["approvalQueue"][number];
      } = {};

      for (const clauseText of commandClauses) {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            workspaceId,
            message: clauseText,
            submitterName: subName,
            submitterRole: subRole,
            siteId: chosen.id,
            siteName: chosen.name,
            ownerPhone: data.businessProfile?.phone,
            staffNames,
            inventoryNames,
            summaryContext,
          }),
        });
        const clauseResult = await res.json();
        lastResult = clauseResult;
        if (res.ok && clauseResult?.success) {
          if (clauseResult.queuedItem) {
            collectedItems.push({
              ...clauseResult.queuedItem,
              status: "pending" as const,
            });
          }
          if (clauseResult.aiResponse) {
            collectedReplies.push(clauseResult.aiResponse);
          }
        }
      }

      const result = {
        ...lastResult,
        success: collectedItems.length > 0 || Boolean(lastResult?.success),
        aiResponse: collectedReplies.join("\n") || lastResult?.aiResponse,
        queuedItem: collectedItems[0] || lastResult?.queuedItem,
      };

      if (result.success) {
        if (collectedItems.length > 0) {
          updateStateAndPersist((prev) => ({
            ...prev,
            approvalQueue: [...collectedItems, ...prev.approvalQueue],
          }));
        }
        const statusFooter =
          collectedItems.length > 0
            ? `\n\n[Request ${collectedItems.map((q) => `#${q.id}`).join(", ")} Staged for Owner Approval]`
            : "";
        setChatMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text:
              collectedItems.length > 0
                ? `✅ ${result.aiResponse}${statusFooter}`
                : `${result.aiResponse || "Logged."}`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            queuedItem: result.queuedItem,
          },
        ]);
      } else {
        showToast(result.error || "Could not process message.");
        setChatMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: `⚠️ ${result.error || "Unable to parse request right now. Please try again."}`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    } catch (err) {
      console.error(err);
      showToast("Network error contacting AI assistant.");
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "⚠️ Network or server error while contacting the AI assistant. Please try again.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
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
      let approvedCount = 0;
      for (const q of pendingItems) {
        const ok = await handleApprovalAction(q.id, "approve");
        if (ok) approvedCount += 1;
      }
      pushBotReply(`✅ Batch Confirmed: ${approvedCount} of ${pendingItems.length} pending requests have been APPROVED and synced to your live database!`);
      return;
    }

    const approveMatch = msg.match(/^APPROVE\s+#?(\d+)/i);
    if (approveMatch) {
      if (currentUser?.role !== "owner") {
        pushBotReply("⛔ Restricted Action: Only the Owner login can approve pending requests.");
        return;
      }
      const id = parseInt(approveMatch[1], 10);
      const ok = await handleApprovalAction(id, "approve");
      pushBotReply(
        ok
          ? `✅ Status Updated: Request #${id} has been APPROVED and committed to the live database.`
          : `⚠️ Could not find or approve pending request #${id}.`
      );
      return;
    }

    const rejectMatch = msg.match(/^REJECT\s+#?(\d+)/i);
    if (rejectMatch) {
      if (currentUser?.role !== "owner") {
        pushBotReply("⛔ Restricted Action: Only the Owner login can decline pending requests.");
        return;
      }
      const id = parseInt(rejectMatch[1], 10);
      const ok = await handleApprovalAction(id, "reject");
      pushBotReply(
        ok
          ? `❌ Status Updated: Request #${id} has been DECLINED.`
          : `⚠️ Could not find or decline request #${id}.`
      );
      return;
    }

    // Route through live Gemini WhatsApp AI Agent (& optionally send to connected WhatsApp phone)
    setIsWhatsappAgentLoading(true);
    try {
      const lowStockNames = data.inventory
        .filter((i) => i.currentStock <= i.minThreshold)
        .map((i) => `${i.name} (${i.currentStock} ${i.unit})`);
      const posTotal =
        data.businessProfile?.accountType === "product_based"
          ? (data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0)
          : 0;
      const res = await fetch("/api/whatsapp/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          workspaceId,
          message: msg,
          ownerPhone,
          sendToWhatsapp: whatsappSyncToPhone && Boolean(ownerPhone),
          crmContext: {
            companyName: data.businessProfile?.companyName,
            totalSalesInr: totalSalesInr + posTotal,
            totalPurchasesInr,
            totalExpensesInr: (data.expenses || []).reduce((acc, e) => acc + (e.amount || 0), 0),
            attendanceSummary: `${data.staff.filter((s) => getStaffDayStatusForDate(s, todayIsoDate) === "present").length} Present, ${data.staff.filter((s) => getStaffDayStatusForDate(s, todayIsoDate) === "half_day").length} Half Day, ${data.staff.filter((s) => getStaffDayStatusForDate(s, todayIsoDate) === "absent").length} Absent, ${data.staff.filter((s) => getStaffDayStatusForDate(s, todayIsoDate) === "unmarked").length} Unmarked (Total ${data.staff.length})`,
            recentUpdates: [
              ...(data.dailyReports || []).slice(0, 3).map((r) => `${r.siteName}: ${r.workCompleted}`),
              ...(data.approvalQueue || []).slice(0, 3).map((q) => `${q.summary} [${q.status}]`),
            ].filter(Boolean),
            inventoryCount: data.inventory.length,
            staffCount: data.staff.length,
            ordersCount: (data.customerOrders || []).length,
            inventoryNames: data.inventory.map((i) => `${i.name} (${i.currentStock} ${i.unit})`),
            staffNames: data.staff.map((s) => `${s.name} (${getStaffDayStatusForDate(s, todayIsoDate)})`),
            lowStockNames,
            pendingApprovals: data.approvalQueue
              .filter((q) => q.status === "pending")
              .map((q) => ({ id: q.id, summary: q.summary, entityType: q.entityType })),
          },
        }),
      });
      const result = await res.json();
      if (res.ok && result.success && result.reply) {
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
            const itemTokens = itemLower
              .split(/\s+/)
              .filter(
                (t: string) =>
                  t.length > 2 &&
                  !["bags", "tons", "inward", "outward", "received", "units", "pcs", "boxes", "stock"].includes(t)
              );
            updateStateAndPersist((prev) => {
              let idx = -1;
              let bestScore = 0;
              prev.inventory.forEach((i, iIdx) => {
                const nLower = i.name.toLowerCase();
                let sc = nLower === itemLower || nLower.includes(itemLower) ? 100 : 0;
                for (const tok of itemTokens) {
                  if (nLower.includes(tok)) sc += 10;
                }
                if (sc > bestScore) {
                  bestScore = sc;
                  idx = iIdx;
                }
              });
              if (idx >= 0) {
                const copy = [...prev.inventory];
                const nextQty = Math.max(0, copy[idx].currentStock + qty);
                copy[idx] = {
                  ...copy[idx],
                  currentStock: nextQty,
                  status: computeStockStatus(nextQty, copy[idx].minThreshold),
                };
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
                    status: computeStockStatus(qty, Math.max(10, Math.round(qty * 0.2))),
                  },
                  ...prev.inventory,
                ],
              };
            });
          } else if (mut.action === "add_sale" && (mut.amount || mut.itemsSummary)) {
            const totalAmt = Number(mut.amount) || 0;
            const gstAmt = isSimpleMode ? 0 : Math.max(0, totalAmt - Math.round(totalAmt / 1.18));
            const baseAmt = totalAmt - gstAmt;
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
            const targetLower = mut.staffName.trim().toLowerCase();
            const status = mut.attendanceStatus || "present";
            const isAllStaff =
              targetLower === "all" ||
              /\b(all\s+staff|all\s+workers|all\s+team|sabhi|everyone)\b/i.test(targetLower);
            if (isAllStaff) {
              updateStateAndPersist((prev) => ({
                ...prev,
                staff: prev.staff.map((st) => ({
                  ...st,
                  attendanceToday: status,
                  attendanceLog: {
                    ...(st.attendanceLog || {}),
                    [todayIsoDate]: status,
                  },
                })),
              }));
            } else {
              const targetTokens = targetLower
                .replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "")
                .split(/\s+/)
                .filter((t: string) => t.length >= 3);
              const matched = data.staff.find((s) => {
                const sLower = s.name.toLowerCase();
                const sClean = sLower.replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "").trim();
                const sTokens = sClean.split(/\s+/).filter((t: string) => t.length >= 3);
                return (
                  sLower.includes(targetLower) ||
                  sClean.includes(targetLower) ||
                  (sClean.length >= 3 && targetLower.includes(sClean)) ||
                  targetTokens.some((tt: string) => sTokens.some((stTok: string) => stTok === tt || stTok.includes(tt)))
                );
              });
              if (matched) {
                handleSetStaffAttendance(matched.id, todayIsoDate, status);
              }
            }
          } else if (mut.action === "add_staff_payment") {
            const payMut = mut as {
              staffName?: string;
              paymentType?: "salary" | "kharch" | "overtime";
              paymentMode?: "CASH" | "UPI" | "BANK";
              paymentDate?: string;
              thekaNo?: string;
              amount?: number;
              itemsSummary?: string;
            };
            const amountNum = Math.abs(Number(payMut.amount || 0));
            if (amountNum > 0) {
              const siteFallback = data.sites?.[0] || data.shops?.[0] || { id: 1, name: "Main Branch" };
              const pType = payMut.paymentType || "salary";
              const pMode = payMut.paymentMode || "CASH";
              const pDate = payMut.paymentDate && /^\d{4}-\d{2}-\d{2}$/.test(payMut.paymentDate) ? payMut.paymentDate : todayIsoDate;
              const synthId = Date.now() + 98;
              updateStateAndPersist((prev) => {
                const synthQueueItem = {
                  id: synthId,
                  entityType: "staff_payment" as const,
                  siteId: siteFallback.id,
                  siteName: siteFallback.name,
                  submitterName: currentUser?.name || "Owner",
                  submitterRole: "Owner",
                  rawAiInput: payMut.itemsSummary || "Staff payment via WhatsApp Agent",
                  summary: `${pDate} · ${pType.toUpperCase()}: ₹${amountNum.toLocaleString("en-IN")} to ${payMut.staffName || "Staff"} (${pMode})`,
                  details: {
                    staffName: payMut.staffName || "",
                    paymentType: pType,
                    amount: amountNum,
                    totalAmount: amountNum,
                    paymentMode: pMode,
                    paymentDate: pDate,
                    ...(payMut.thekaNo ? { thekaNo: payMut.thekaNo } : {}),
                    note: payMut.itemsSummary || "Logged via WhatsApp Agent",
                  },
                  aiConfidence: 0.96,
                  status: "approved" as const,
                  timestamp: "Just now",
                };
                return applyApprovalToState(
                  { ...prev, approvalQueue: [synthQueueItem, ...prev.approvalQueue] },
                  synthId,
                  "approve"
                );
              });
            }
          } else if (mut.action === "add_expense") {
            const expMut = mut as {
              category?: string;
              amount?: number;
              description?: string;
              itemsSummary?: string;
            };
            const amountNum = Number(expMut.amount || 0);
            if (amountNum > 0) {
              const siteFallback = data.sites?.[0] || data.shops?.[0] || { id: 1, name: "Main Branch" };
              const synthId = Date.now() + 97;
              updateStateAndPersist((prev) => {
                const synthQueueItem = {
                  id: synthId,
                  entityType: "site_expense" as const,
                  siteId: siteFallback.id,
                  siteName: siteFallback.name,
                  submitterName: currentUser?.name || "Owner",
                  submitterRole: "Owner",
                  rawAiInput: expMut.description || expMut.itemsSummary || "Expense via AI Agent",
                  summary: `${expMut.category || "Other Petty Expense"}: ₹${amountNum.toLocaleString("en-IN")}`,
                  details: {
                    category: expMut.category || "Other Petty Expense",
                    amount: amountNum,
                    description: expMut.description || expMut.itemsSummary || "Logged via AI Agent",
                  },
                  aiConfidence: 0.96,
                  status: "approved" as const,
                  timestamp: "Just now",
                };
                return applyApprovalToState(
                  {
                    ...prev,
                    approvalQueue: [synthQueueItem, ...prev.approvalQueue],
                  },
                  synthId,
                  "approve"
                );
              });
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
        credentials: "include",
        body: JSON.stringify({
          keyword: researchKeyword,
          city: researchCity,
          includeIndiaMart,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setResearchDossier(result.dossier);
      } else {
        showToast(result.error || "Unable to run Market Research agent.");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error running Market Research agent.");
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
        credentials: "include",
        body: JSON.stringify({
          leadName: callLeadName,
          phone: callLeadPhone,
          requirement: callRequirement,
          offering: "Direct manufacturer supply, GST compliance, 24-hr site delivery",
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setCallResult(result.callResult);
      } else {
        showToast(result.error || "Unable to run AI Calling agent.");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error running AI Calling agent.");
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
        credentials: "include",
        body: JSON.stringify({
          videoTitle,
          prompt: adPrompt,
          city: "Delhi NCR, Gurugram, Noida",
          dailyBudget: adBudget,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setMetaAdResult(result.adResult);
      } else {
        showToast(result.error || "Unable to run Meta Ads agent.");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error running Meta Ads agent.");
    } finally {
      setIsMetaLoading(false);
    }
  };

  // CSV Exporters (UTF-8 BOM, Formula-Safe, Excel/CA Ready)
  const exportSalesCSV = () => {
    const res = exportSalesLedgerCsv(data, { includePosBills: true });
    if (!res) {
      showToast("No sales invoices or counter bills available to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} sales records to CSV.`);
  };

  const exportPurchasesCSV = () => {
    const res = exportPurchasesLedgerCsv(data);
    if (!res) {
      showToast("No purchase records available to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} purchase orders to CSV.`);
  };

  const exportGstr1CSV = () => {
    const res = exportGstr1SummaryCsv(data);
    if (!res) {
      showToast("No GST invoices or counter bills available to export for GSTR-1.");
      return;
    }
    showToast(`Downloaded GSTR-1 Tax CSV (${res.exportedCount} records).`);
  };

  const exportMidStockCSV = () => {
    const res = exportStockRegisterCsv(filteredInventory, data.businessProfile?.companyName);
    if (!res) {
      showToast("No stock items available to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} stock items to CSV.`);
  };

  const exportExpensesCSV = () => {
    const res = exportExpensesCsv(data);
    if (!res) {
      showToast("No expenses recorded to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} expenses to CSV.`);
  };

  const exportStaffCSV = (yearMonth = currentYearMonth) => {
    const targetMonth = typeof yearMonth === "string" && yearMonth ? yearMonth : currentYearMonth;
    const payrollRows = data.staff.map((st) => {
      const cal = getStaffAttendanceSummary(st, targetMonth);
      return {
        name: st.name,
        roleType: st.roleType,
        trade: st.trade,
        siteName: st.siteName,
        phone: st.phone,
        presentDays: cal.present,
        halfDays: cal.half,
        absentDays: cal.absent,
        effectiveDays: cal.effectiveDays,
        baseRateLabel: st.dailyWage
          ? `Rs ${st.dailyWage}/day`
          : `Rs ${(st.monthlySalary || 0).toLocaleString("en-IN")}/mo`,
        earnedSalary: cal.earnedSalary,
        overtimePay: cal.overtimePay,
        pfDeduction: cal.pfDeduction,
        advancePaid: cal.advancePaid,
        salaryPaid: cal.salaryPaid,
        balanceDue: cal.balanceDue,
        advanceRecoveryDue: cal.advanceRecoveryDue,
        lastPaymentDate: [...(st.salaryPayments || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0]?.date || "",
        netPayable: cal.netPayable,
      };
    });
    const res = exportStaffPayrollCsv(payrollRows, targetMonth, data.businessProfile?.companyName);
    if (!res) {
      showToast("No staff or labor records available to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} staff payroll records (${targetMonth}) to CSV.`);
  };

  const exportPnLCSV = () => {
    const isProductAccount = data.businessProfile?.accountType === "product_based";
    const posTotalInr = (data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0);
    const posCreditTotal = isProductAccount
      ? (data.shopSales || []).reduce((acc, b) => acc + getShopSaleCreditDue(b), 0)
      : 0;
    const combinedSalesInr = isProductAccount ? totalSalesInr + posTotalInr : totalSalesInr;
    exportProfitLossReportCsv(data, {
      invoiceSalesInr: totalSalesInr,
      posSalesInr: posTotalInr,
      combinedSalesInr,
      purchasesInr: totalPurchasesInr,
      expensesInr: totalExpensesInr,
      netProfitInr: combinedSalesInr - totalPurchasesInr - totalExpensesInr,
      receivablesInr: totalDebtorsReceivablesInr + posCreditTotal,
      payablesInr: totalCreditorsPayablesInr,
      netGstPayableInr,
      inventoryWorthInr: totalInventoryValuationInr,
    });
    showToast("Downloaded Financial P&L Report CSV!");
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

  const handleUpdateSiteProgress = (
    siteId: number,
    nextProgress: number,
    nextStatus?: MockState["sites"][number]["status"]
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextProgress)));
    updateStateAndPersist((prev) => ({
      ...prev,
      sites: prev.sites.map((s) => {
        if (s.id !== siteId) return s;
        const resolvedStatus =
          nextStatus || (clamped >= 100 ? "completed" : clamped > 0 && s.status === "planning" ? "in_progress" : s.status);
        return { ...s, progressPercent: clamped, status: resolvedStatus };
      }),
    }));
    showToast(`Site updated: ${clamped}% complete`);
  };

  const handleUpdateSiteDetails = (siteId: number, patch: SiteEditPatch) => {
    const cleanName = patch.name.trim();
    const cleanCode = patch.code.trim().toUpperCase();
    if (!cleanName || !cleanCode) return;
    updateStateAndPersist((prev) => {
      const prevSite = prev.sites.find((s) => s.id === siteId);
      const oldName = prevSite?.name;
      const syncSiteName = <T extends { siteId?: number; siteName: string }>(arr: T[]): T[] =>
        arr.map((row) =>
          row.siteId === siteId || (oldName && row.siteName === oldName) ? { ...row, siteName: cleanName } : row
        );
      return {
        ...prev,
        sites: prev.sites.map((s) =>
          s.id === siteId
            ? {
              ...s,
              name: cleanName,
              code: cleanCode,
              clientName: patch.clientName.trim() || "Direct Client",
              managerName: patch.managerName.trim() || s.managerName,
              location: patch.location.trim() || s.location,
              city: patch.city.trim() || s.city,
              state: patch.state.trim() || s.state,
              budget: Math.max(0, Number(patch.budget) || 0),
              status: patch.status,
            }
            : s
        ),
        sales: syncSiteName(prev.sales),
        purchases: syncSiteName(prev.purchases),
        staff: syncSiteName(prev.staff),
        inventory: syncSiteName(prev.inventory),
        dailyReports: syncSiteName(prev.dailyReports),
        siteVariations: prev.siteVariations ? syncSiteName(prev.siteVariations) : prev.siteVariations,
        expenses: (prev.expenses || []).map((ex) =>
          oldName && ex.branchName === oldName ? { ...ex, branchName: cleanName } : ex
        ),
      };
    });
    showToast(`Updated project "${cleanName}"!`);
  };

  const handleDeleteSite = (siteId: number, siteName: string) => {
    if (!confirm(`Delete site "${siteName}"? Records referencing it remain in history.`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      sites: prev.sites.filter((s) => s.id !== siteId),
    }));
    if (selectedSiteFilter === siteId) setSelectedSiteFilter("all");
    showToast(`Site "${siteName}" deleted.`);
  };

  const handleCreateWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseForm.name.trim()) return;
    const newWarehouse = {
      id: Date.now(),
      name: warehouseForm.name.trim(),
      code: warehouseForm.code.trim().toUpperCase() || `WH-${Math.floor(100 + Math.random() * 900)}`,
      type: warehouseForm.type,
      location: warehouseForm.location.trim() || (isSimpleMode ? "Main Godown / Yard" : "Main Stockyard / Store"),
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

  const handleUpdateWarehouse = (
    whId: number,
    patch: {
      name: string;
      code: string;
      type: "central_hub" | "site_store";
      location: string;
      city: string;
      managerName: string;
      contactPhone: string;
      capacitySqft: number;
    }
  ) => {
    const cleanName = patch.name.trim();
    if (!cleanName) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      warehouses: (prev.warehouses || []).map((w) =>
        w.id === whId
          ? {
            ...w,
            name: cleanName,
            code: patch.code.trim().toUpperCase() || w.code,
            type: patch.type,
            location: patch.location.trim() || w.location,
            city: patch.city.trim() || w.city,
            managerName: patch.managerName.trim() || w.managerName,
            contactPhone: patch.contactPhone.trim() || w.contactPhone,
            capacitySqft: Number(patch.capacitySqft) || w.capacitySqft,
          }
          : w
      ),
      inventory: prev.inventory.map((item) =>
        item.warehouseId === whId ? { ...item, warehouseName: cleanName, siteName: cleanName } : item
      ),
    }));
    showToast(`Storehouse "${cleanName}" updated!`);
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
    setInventoryForm({
      siteId: "",
      name: "",
      category: isProduct ? "General Store" : "Cement",
      unit: isProduct ? "Pcs" : "Bags",
      currentStock: "",
      minThreshold: isProduct ? "10" : "50",
      unitCost: "",
    });
    setModalOpen("none");
    triggerMotionConfirm("saved", isProduct ? "PRODUCT ADDED" : "STOCK ITEM ADDED", `${newItem.name} (${newItem.currentStock} ${newItem.unit})`);
  };

  const handleQuickAddProduct = (payload: {
    name: string;
    category?: string;
    unit: string;
    unitCost: number;
    currentStock: number;
    minThreshold?: number;
  }) => {
    const cleanName = payload.name.trim();
    if (!cleanName) return null;
    const isProduct = dataRef.current.businessProfile?.accountType === "product_based";
    const defaultBranch = isProduct
      ? (dataRef.current.shops || [])[0] || (dataRef.current.warehouses || [])[0]
      : dataRef.current.sites[0] || (dataRef.current.warehouses || [])[0];
    const qty = Math.max(0, Number(payload.currentStock) || 0);
    const threshold = Math.max(1, Number(payload.minThreshold) || 10);
    const computedStatus: "healthy" | "low_stock" | "critical" =
      qty === 0 ? "critical" : qty <= threshold ? "low_stock" : "healthy";
    const newItem = {
      id: Date.now(),
      siteId: defaultBranch?.id || 1,
      siteName: defaultBranch?.name || (isProduct ? "Main Shop" : "Main Site"),
      name: cleanName,
      category: payload.category || "General Store",
      unit: payload.unit.trim() || "Pcs",
      currentStock: qty,
      minThreshold: threshold,
      unitCost: Math.max(0, Number(payload.unitCost) || 0),
      status: computedStatus,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: [newItem, ...prev.inventory],
    }));
    showToast(`Product "${newItem.name}" added to listing!`);
    return newItem;
  };

  const handleQuickAdjustStock = (itemId: number, delta: number) => {
    if (!delta) return;
    const targetItem = data.inventory.find((item) => item.id === itemId);
    if (!targetItem) return;
    const prevQty = targetItem.currentStock;
    const nextQty = Math.max(0, prevQty + delta);
    const actualDelta = nextQty - prevQty;
    const nextStatus: "healthy" | "low_stock" | "critical" =
      nextQty === 0 ? "critical" : nextQty <= targetItem.minThreshold ? "low_stock" : "healthy";
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.id === itemId ? { ...item, currentStock: nextQty, status: nextStatus } : item
      ),
    }));
    if (actualDelta !== 0) {
      setEasyStockLogs((prevLogs) => [
        {
          id: Date.now(),
          itemId,
          itemName: targetItem.name,
          unit: targetItem.unit,
          delta: actualDelta,
          prevQty,
          nextQty,
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        },
        ...prevLogs.slice(0, 7),
      ]);
      showToast(`${targetItem.name}: ${nextQty} ${targetItem.unit} (${actualDelta > 0 ? `+${actualDelta}` : actualDelta})`);
    } else {
      showToast(`${targetItem.name} is already at 0 ${targetItem.unit}`);
    }
  };

  const handleUndoStockMovement = (logId: number) => {
    const entry = easyStockLogs.find((l) => l.id === logId);
    if (!entry) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.id !== entry.itemId) return item;
        const restoredQty = Math.max(0, entry.prevQty);
        const nextStatus: "healthy" | "low_stock" | "critical" =
          restoredQty === 0 ? "critical" : restoredQty <= item.minThreshold ? "low_stock" : "healthy";
        return { ...item, currentStock: restoredQty, status: nextStatus };
      }),
    }));
    setEasyStockLogs((prev) => prev.filter((l) => l.id !== logId));
    showToast(`Undid change: ${entry.itemName} restored to ${entry.prevQty} ${entry.unit}`);
  };

  const handleLoadStarterInventory = (
    starterItems: Array<{ name: string; category: string; unit: string; currentStock: number; minThreshold: number; unitCost: number }>
  ) => {
    const isProduct = data.businessProfile?.accountType === "product_based";
    const defaultLoc =
      (data.warehouses || [])[0] ||
      (isProduct ? data.shops?.[0] : data.sites[0]);
    const isWh = Boolean((data.warehouses || [])[0]);
    const created = starterItems.map((t, idx) => ({
      id: Date.now() + idx,
      siteId: defaultLoc?.id || 1,
      siteName: defaultLoc?.name || (isProduct ? "Main Branch" : "Main Site"),
      warehouseId: isWh ? (data.warehouses[0]?.id || undefined) : undefined,
      warehouseName: isWh ? (data.warehouses[0]?.name || undefined) : undefined,
      name: t.name,
      category: t.category,
      unit: t.unit,
      currentStock: t.currentStock,
      minThreshold: t.minThreshold,
      unitCost: t.unitCost,
      status: (t.currentStock === 0 ? "critical" : t.currentStock <= t.minThreshold ? "low_stock" : "healthy") as
        | "healthy"
        | "low_stock"
        | "critical",
    }));
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: [...created, ...prev.inventory],
    }));
    showToast(`Loaded ${created.length} starter items!`);
    triggerMotionConfirm("saved", "STARTER STOCK LOADED", `${created.length} items ready for quick + / -`);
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
    const targetSale = dataRef.current.sales.find((s) => s.id === saleId);
    const settleDate = new Date().toISOString().split("T")[0];
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => {
        if (s.id !== saleId) return s;
        const rem = getSaleCollectibleDue(s);
        return rem > 0
          ? appendBillPaymentToSale(s, {
              amount: rem,
              mode: s.partialMode || "UPI",
              date: settleDate,
              note: "Marked full paid",
            })
          : { ...s, paidAmount: s.totalAmount, paymentStatus: "paid" as const };
      }),
      customerOrders: targetSale
        ? (prev.customerOrders || []).map((o) =>
          o.convertedToInvoice === targetSale.invoiceNumber
            ? { ...o, paymentStatus: "paid" as const }
            : o
        )
        : prev.customerOrders,
      shopSales: targetSale
        ? (prev.shopSales || []).map((b) => {
          if (b.billNumber !== targetSale.invoiceNumber || b.paymentMode !== "CREDIT") return b;
          const rem = getShopSaleCreditDue(b);
          return rem > 0
            ? appendBillPaymentToShopSale(b, {
                amount: rem,
                mode: b.partialMode || "UPI",
                date: settleDate,
                note: "Marked full paid",
              })
            : { ...b, paymentMode: b.partialMode || ("UPI" as const), paidAmount: b.totalAmount };
        })
        : prev.shopSales,
    }));
    showToast("Payment received — Invoice marked Paid!");
  };

  const handleReleaseRetention = (saleId: number) => {
    const target = dataRef.current.sales.find((s) => s.id === saleId);
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === saleId ? { ...s, retentionReleased: true } : s)),
    }));
    showToast(`Released DLP retention for ${target?.invoiceNumber || "invoice"}.`);
  };

  const handleMarkShopSalePaid = (saleId: number) => {
    const targetBill = (dataRef.current.shopSales || []).find((b) => b.id === saleId);
    const settleDate = new Date().toISOString().split("T")[0];
    updateStateAndPersist((prev) => ({
      ...prev,
      shopSales: (prev.shopSales || []).map((b) => {
        if (b.id !== saleId) return b;
        const rem = getShopSaleCreditDue(b);
        return rem > 0
          ? appendBillPaymentToShopSale(b, {
              amount: rem,
              mode: b.partialMode || "UPI",
              date: settleDate,
              note: "Marked full paid",
            })
          : { ...b, paymentMode: b.partialMode || ("UPI" as const), paidAmount: b.totalAmount };
      }),
      sales: targetBill
        ? prev.sales.map((s) => {
          if (s.invoiceNumber !== targetBill.billNumber) return s;
          const rem = getSaleCollectibleDue(s);
          return rem > 0
            ? appendBillPaymentToSale(s, {
                amount: rem,
                mode: s.partialMode || "UPI",
                date: settleDate,
                note: "Marked full paid",
              })
            : { ...s, paidAmount: s.totalAmount, paymentStatus: "paid" as const };
        })
        : prev.sales,
    }));
    showToast("Credit POS bill settled & marked Paid!");
  };

  const handleMarkPurchasePaid = (poId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) =>
        p.id === poId ? { ...p, paidAmount: p.totalAmount, paymentStatus: "paid" as const } : p
      ),
    }));
    showToast("Supplier bill marked Paid!");
  };

  const handleDeleteSale = (saleId: number, invoiceNumber: string) => {
    if (userRole !== "owner") {
      showToast("Only the Owner can delete bills.");
      return;
    }
    const target = dataRef.current.sales.find((s) => s.id === saleId);
    const hasStock = Boolean(target?.lineItems && target.lineItems.length > 0);
    if (!confirm(`Delete bill "${invoiceNumber}"?${hasStock ? " Stock quantities will be restored." : ""}`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: prev.sales.filter((s) => s.id !== saleId),
      inventory: hasStock ? restoreInventoryStock(prev.inventory, target?.lineItems) : prev.inventory,
    }));
    if (selectedBillForEdit?.kind === "invoice" && selectedBillForEdit.id === saleId) {
      setSelectedBillForEdit(null);
    }
    showToast(`Deleted ${invoiceNumber}${hasStock ? " & restored stock" : ""}.`);
  };

  const handleDeleteShopSale = (saleId: number, billNumber: string) => {
    if (userRole !== "owner") {
      showToast("Only the Owner can delete POS bills.");
      return;
    }
    const target = (dataRef.current.shopSales || []).find((b) => b.id === saleId);
    const hasStock = Boolean(target?.lineItems && target.lineItems.length > 0);
    if (!confirm(`Delete POS bill "${billNumber}"?${hasStock ? " Stock quantities will be restored." : ""}`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      shopSales: (prev.shopSales || []).filter((b) => b.id !== saleId),
      sales: prev.sales.filter((s) => s.invoiceNumber !== billNumber),
      inventory: hasStock ? restoreInventoryStock(prev.inventory, target?.lineItems) : prev.inventory,
    }));
    if (selectedBillForEdit?.kind === "pos" && selectedBillForEdit.id === saleId) {
      setSelectedBillForEdit(null);
    }
    showToast(`Deleted ${billNumber}${hasStock ? " & restored stock" : ""}.`);
  };

  const handleAddBillPayment = (payload: {
    kind: "pos" | "invoice";
    id: number;
    amount: number;
    mode: "CASH" | "UPI" | "CARD";
    date: string;
    note: string;
  }) => {
    if (payload.amount <= 0) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      shopSales:
        payload.kind === "pos"
          ? (prev.shopSales || []).map((b) => (b.id === payload.id ? appendBillPaymentToShopSale(b, payload) : b))
          : prev.shopSales,
      sales:
        payload.kind === "invoice"
          ? prev.sales.map((s) => (s.id === payload.id ? appendBillPaymentToSale(s, payload) : s))
          : prev.sales,
    }));
    showToast(`Recorded ₹${payload.amount.toLocaleString("en-IN")} payment (${payload.date})!`);
    triggerMotionConfirm("saved", "PAYMENT RECORDED", `₹${payload.amount.toLocaleString("en-IN")} via ${payload.mode}`);
  };

  const handleSaveBillEdit = (payload: {
    kind: "pos" | "invoice";
    id: number;
    partyName: string;
    phone: string;
    itemsSummary: string;
    billDate: string;
    dueDate: string;
    totalAmount: number;
    gstRatePct: number;
  }) => {
    updateStateAndPersist((prev) => {
      if (payload.kind === "pos") {
        return {
          ...prev,
          shopSales: (prev.shopSales || []).map((b) => {
            if (b.id !== payload.id) return b;
            const total = payload.totalAmount;
            const tax = payload.gstRatePct > 0 ? Math.round(total * (payload.gstRatePct / (100 + payload.gstRatePct))) : 0;
            const prevPaid = Math.min(total, Math.max(0, Number(b.paidAmount || (b.paymentMode !== "CREDIT" ? b.totalAmount : 0))));
            const nextMode = prevPaid >= total ? b.partialMode || (b.paymentMode !== "CREDIT" ? b.paymentMode : "CASH") : "CREDIT";
            return {
              ...b,
              customerName: payload.partyName,
              customerPhone: payload.phone,
              itemsSummary: payload.itemsSummary,
              date: payload.billDate,
              gstRatePct: payload.gstRatePct,
              taxGst: tax,
              totalAmount: total,
              paidAmount: prevPaid,
              paymentMode: nextMode,
            };
          }),
        };
      }
      return {
        ...prev,
        sales: prev.sales.map((s) => {
          if (s.id !== payload.id) return s;
          const total = payload.totalAmount;
          const tax = payload.gstRatePct > 0 ? Math.round(total * (payload.gstRatePct / (100 + payload.gstRatePct))) : 0;
          const base = Math.max(0, total - tax);
          const prevPaid = Math.min(total, Math.max(0, Number(s.paidAmount || (s.paymentStatus === "paid" ? s.totalAmount : 0))));
          const netCap = Math.max(0, total - (!s.retentionReleased ? s.retentionHeld || 0 : 0) - (s.tdsDeducted || 0));
          const nextStatus = prevPaid >= netCap ? ("paid" as const) : prevPaid > 0 ? ("partial" as const) : ("unpaid" as const);
          return {
            ...s,
            clientName: payload.partyName,
            clientPhone: payload.phone,
            itemsSummary: payload.itemsSummary,
            billDate: payload.billDate,
            dueDate: payload.dueDate,
            gstRatePct: payload.gstRatePct,
            amount: base,
            taxGst: tax,
            totalAmount: total,
            paidAmount: prevPaid,
            paymentStatus: nextStatus,
          };
        }),
      };
    });
    setSelectedBillForEdit(null);
    showToast("Bill updated!");
    triggerMotionConfirm("saved", "BILL UPDATED", `${payload.partyName} • ₹${payload.totalAmount.toLocaleString("en-IN")}`);
  };

  const handleDeletePurchase = (poId: number, poNumber: string) => {
    if (userRole !== "owner") {
      showToast("Only the Owner can delete purchase orders.");
      return;
    }
    if (!confirm(`Delete purchase order "${poNumber}"?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.filter((p) => p.id !== poId),
    }));
    showToast(`Deleted ${poNumber}.`);
  };

  const handleDeleteExpense = (expId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      expenses: (prev.expenses || []).filter((e) => e.id !== expId),
    }));
    showToast("Expense removed.");
  };

  const handleConvertQuotation = (quoteId: number, target: "order" | "sale" | "site") => {
    const q = (data.quotations || []).find((item) => item.id === quoteId);
    if (!q) return;
    const todayStr = new Date().toISOString().split("T")[0];
    const isProduct = data.businessProfile?.accountType === "product_based";
    const primaryLoc = isProduct
      ? (selectedShopFilter !== "all"
        ? (data.shops || []).find((s) => s.id === selectedShopFilter)
        : (data.shops || [])[0])
      : (selectedSiteFilter !== "all"
        ? data.sites.find((s) => s.id === selectedSiteFilter)
        : data.sites[0]);

    if (target === "site") {
      const code = `PRJ-${Math.floor(100 + Math.random() * 900)}`;
      const newSite = {
        id: Date.now(),
        name: `${q.customerName} — ${q.itemsSummary.slice(0, 32)}`,
        code,
        clientName: q.customerName,
        location: "Client Site",
        city: data.businessProfile?.city || "Delhi NCR",
        state: data.businessProfile?.state || "India",
        budget: q.totalAmount || 100000,
        spent: 0,
        status: "in_progress" as const,
        progressPercent: 5,
        managerName: data.businessProfile?.ownerName || "Owner",
        activeLabor: 0,
      };
      updateStateAndPersist((prev) => ({
        ...prev,
        sites: [newSite, ...prev.sites],
        quotations: (prev.quotations || []).map((it) =>
          it.id === quoteId ? { ...it, status: "converted" as const, convertedToBill: code } : it
        ),
      }));
      setActiveView("sites");
      triggerMotionConfirm("saved", "QUOTE TO PROJECT SITE", `${q.quoteNumber} → ${newSite.name}`);
      return;
    }

    if (target === "order") {
      const orderNum = `ORD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
      const newOrd = {
        id: Date.now(),
        orderNumber: orderNum,
        shopId: primaryLoc?.id || 1,
        shopName: primaryLoc?.name || "Main Branch",
        customerName: q.customerName,
        customerPhone: q.customerPhone,
        deliveryAddress: "Pickup / Local Delivery",
        itemsSummary: q.itemsSummary,
        inventoryItemId: q.inventoryItemId,
        quantity: q.quantity,
        totalAmount: q.totalAmount,
        paymentStatus: "unpaid" as const,
        orderStatus: "new_order" as const,
        orderDate: todayStr,
        deliveryDate: todayStr,
        channel: "Counter" as const,
      };
      updateStateAndPersist((prev) => ({
        ...prev,
        customerOrders: [newOrd, ...(prev.customerOrders || [])],
        quotations: (prev.quotations || []).map((it) =>
          it.id === quoteId ? { ...it, status: "converted" as const, convertedToBill: orderNum } : it
        ),
      }));
      setSalesTab("orders");
      triggerMotionConfirm("saved", "QUOTE TO ORDER", `${q.quoteNumber} → ${orderNum}`);
      return;
    }

    const invNum = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const gstAmt = isSimpleMode ? 0 : Math.max(0, q.totalAmount - Math.round(q.totalAmount / 1.18));
    const baseAmt = q.totalAmount - gstAmt;
    const newSale = {
      id: Date.now(),
      siteId: primaryLoc?.id || 1,
      siteName: primaryLoc?.name || (isProduct ? "Main Branch" : "Main Site"),
      invoiceNumber: invNum,
      clientName: q.customerName,
      amount: baseAmt,
      taxGst: gstAmt,
      totalAmount: q.totalAmount,
      paymentStatus: "unpaid" as const,
      dueDate: todayStr,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: [newSale, ...prev.sales],
      quotations: (prev.quotations || []).map((it) =>
        it.id === quoteId ? { ...it, status: "converted" as const, convertedToBill: invNum } : it
      ),
    }));
    setSalesTab("invoices");
    triggerMotionConfirm("saved", "QUOTE TO INVOICE", `${q.quoteNumber} → ${invNum}`);
  };

  const handleUpdateInventoryFull = (itemId: number, payload: EasyStockEditPayload) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        if (item.id !== itemId) return item;
        const unitCost = Number.isFinite(payload.unitCost) && payload.unitCost >= 0 ? payload.unitCost : item.unitCost;
        const minThreshold = Number.isFinite(payload.minThreshold) && payload.minThreshold >= 0 ? payload.minThreshold : item.minThreshold;
        let siteId = item.siteId;
        let siteName = item.siteName;
        let warehouseId = item.warehouseId;
        let warehouseName = item.warehouseName;
        const rawLoc = (payload.siteIdInput || "").trim();
        if (rawLoc.startsWith("wh:")) {
          const whId = Number(rawLoc.slice(3)) || 0;
          const targetWh = (prev.warehouses || []).find((w) => w.id === whId);
          if (targetWh) {
            siteId = targetWh.id;
            siteName = targetWh.name;
            warehouseId = targetWh.id;
            warehouseName = targetWh.name;
          }
        } else if (rawLoc.startsWith("loc:")) {
          const bId = Number(rawLoc.slice(4)) || 0;
          const targetBranch =
            prev.businessProfile?.accountType === "product_based"
              ? (prev.shops || []).find((s) => s.id === bId)
              : prev.sites.find((s) => s.id === bId);
          if (targetBranch) {
            siteId = targetBranch.id;
            siteName = targetBranch.name;
            warehouseId = undefined;
            warehouseName = undefined;
          }
        }
        const status: "healthy" | "low_stock" | "critical" =
          item.currentStock === 0 ? "critical" : item.currentStock <= minThreshold ? "low_stock" : "healthy";
        return {
          ...item,
          name: payload.name || item.name,
          category: payload.category || item.category,
          unit: payload.unit || item.unit,
          unitCost,
          minThreshold,
          siteId,
          siteName,
          warehouseId,
          warehouseName,
          status,
          ...(payload.hsnCode !== undefined ? { hsnCode: payload.hsnCode || undefined } : {}),
          ...(payload.batchNo !== undefined ? { batchNo: payload.batchNo || undefined } : {}),
          ...(payload.storageBay !== undefined ? { storageBay: payload.storageBay || undefined } : {}),
        };
      }),
    }));
    showToast("Item details, rate & location updated!");
  };

  const handleCreateSale = (
    e: React.FormEvent,
    raOpts?: {
      billType?: "tax_invoice" | "ra_bill" | "milestone" | "amc";
      workDescription?: string;
      retentionPct?: number;
      tdsPct?: number;
      lineItems?: Array<{ inventoryItemId: number; name: string; quantity: number; unit: string; unitPrice: number }>;
    }
  ) => {
    e.preventDefault();
    if (!saleForm.amount) return;
    const isProduct = data.businessProfile?.accountType === "product_based";
    const amt = Number(saleForm.amount) || 0;
    const effectiveGstRate =
      saleForm.gstRatePct !== "" ? Number(saleForm.gstRatePct) || 0 : isSimpleMode ? 0 : 18;
    const tax = effectiveGstRate > 0 ? Math.round((amt * effectiveGstRate) / 100) : 0;
    const sId = Number(saleForm.siteId) || (isProduct ? data.shops?.[0]?.id : data.sites[0]?.id) || 1;
    const targetLoc = isProduct
      ? (data.shops || []).find((s) => s.id === sId)
      : data.sites.find((s) => s.id === sId);
    const fallbackPrefix = raOpts?.billType === "ra_bill" ? "RA" : raOpts?.billType === "milestone" ? "MIL" : raOpts?.billType === "amc" ? "AMC" : "INV";
    const invNo = saleForm.invoiceNumber.trim() || `${fallbackPrefix}-${String(Date.now()).slice(-4)}`;
    const retentionHeld = raOpts?.retentionPct && raOpts.retentionPct > 0 ? Math.round((amt * raOpts.retentionPct) / 100) : undefined;
    const tdsDeducted = raOpts?.tdsPct && raOpts.tdsPct > 0 ? Math.round((amt * raOpts.tdsPct) / 100) : undefined;

    const cleanBiz = saleForm.clientBusinessName.trim();
    const cleanPhone = saleForm.clientPhone.trim();
    const cleanAddr = saleForm.clientAddress.trim();
    const cleanGstin = saleForm.clientGstin.trim().toUpperCase();
    const cleanDesc = saleForm.itemsSummary.trim();
    const lineItems = raOpts?.lineItems && raOpts.lineItems.length > 0 ? raOpts.lineItems : undefined;

    const deductMap = new Map<number, number>();
    if (lineItems) {
      for (const li of lineItems) {
        deductMap.set(li.inventoryItemId, (deductMap.get(li.inventoryItemId) || 0) + li.quantity);
      }
    }

    const newSale: MockState["sales"][number] = {
      id: Date.now(),
      siteId: sId,
      siteName: targetLoc?.name || (isProduct ? "Main Shop" : "Main Site"),
      invoiceNumber: invNo,
      clientName: saleForm.clientName.trim() || cleanBiz || "Walk-In Customer",
      ...(cleanBiz ? { clientBusinessName: cleanBiz } : {}),
      ...(cleanPhone ? { clientPhone: cleanPhone } : {}),
      ...(cleanAddr ? { clientAddress: cleanAddr } : {}),
      ...(cleanGstin ? { clientGstin: cleanGstin } : {}),
      ...(cleanDesc ? { itemsSummary: cleanDesc } : {}),
      ...(lineItems ? { lineItems } : {}),
      gstRatePct: effectiveGstRate,
      ...(raOpts?.billType ? { billType: raOpts.billType } : {}),
      ...(raOpts?.workDescription ? { workDescription: raOpts.workDescription } : {}),
      amount: amt,
      taxGst: tax,
      totalAmount: amt + tax,
      ...(retentionHeld ? { retentionHeld, retentionReleased: false } : {}),
      ...(tdsDeducted ? { tdsDeducted } : {}),
      ...(saleForm.paymentStatus === "partial"
        ? (() => {
            const total = amt + tax;
            const paidNow = Math.min(total, Math.max(0, Number(saleForm.paidAmount) || 0));
            const effPaidDate = saleForm.partialPaidDate || saleForm.billDate || new Date().toISOString().split("T")[0];
            const initEntry = paidNow > 0 ? [{ id: Date.now() + 1, date: effPaidDate, amount: paidNow, mode: saleForm.partialMode, note: "Paid on bill" }] : [];
            if (paidNow >= total) {
              return { paidAmount: total, partialMode: saleForm.partialMode, partialPaidDate: effPaidDate, paymentHistory: initEntry, paymentStatus: "paid" as const };
            }
            if (paidNow > 0) {
              return { paidAmount: paidNow, partialMode: saleForm.partialMode, partialPaidDate: effPaidDate, paymentHistory: initEntry, paymentStatus: "partial" as const };
            }
            return { paidAmount: 0, paymentStatus: "unpaid" as const };
          })()
        : saleForm.paymentStatus === "paid"
          ? (() => {
              const billDt = saleForm.billDate || new Date().toISOString().split("T")[0];
              const tot = amt + tax;
              return {
                paidAmount: tot,
                partialPaidDate: billDt,
                paymentHistory: tot > 0 ? [{ id: Date.now() + 1, date: billDt, amount: tot, mode: "CASH" as const, note: "Full payment on bill" }] : [],
                paymentStatus: "paid" as const,
              };
            })()
          : { paidAmount: 0, paymentStatus: "unpaid" as const }),
      billDate: saleForm.billDate || new Date().toISOString().split("T")[0],
      dueDate: saleForm.dueDate || saleForm.billDate || new Date().toISOString().split("T")[0],
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: [newSale, ...prev.sales],
      inventory:
        deductMap.size > 0
          ? prev.inventory.map((item) => {
            const qtyOut = deductMap.get(item.id);
            if (!qtyOut) return item;
            const nextQty = Math.max(0, item.currentStock - qtyOut);
            return {
              ...item,
              currentStock: nextQty,
              status: computeStockStatus(nextQty, item.minThreshold),
            };
          })
          : prev.inventory,
    }));
    setSaleForm({
      siteId: "",
      invoiceNumber: "",
      clientName: "",
      clientBusinessName: "",
      clientPhone: "",
      clientAddress: "",
      clientGstin: "",
      itemsSummary: "",
      gstRatePct: "",
      amount: "",
      paymentStatus: "unpaid",
      paidAmount: "",
      partialMode: "CASH",
      partialPaidDate: "",
      billDate: "",
      dueDate: "",
    });
    setModalOpen("none");
    const creditLeft = Math.max(0, newSale.totalAmount - (newSale.paidAmount || 0));
    triggerMotionConfirm(
      "saved",
      "BILL SAVED",
      newSale.paymentStatus === "partial"
        ? `${invNo}: Paid ₹${(newSale.paidAmount || 0).toLocaleString("en-IN")} · Credit ₹${creditLeft.toLocaleString("en-IN")}`
        : `${invNo} (₹${newSale.totalAmount.toLocaleString("en-IN")}) created`
    );
  };

  const handleCreatePurchase = (
    e: React.FormEvent,
    restockOpts?: { itemId?: number; qty?: number; autoRestock?: boolean }
  ) => {
    e.preventDefault();
    if (!purchaseForm.poNumber || !purchaseForm.totalAmount) return;
    const isProduct = data.businessProfile?.accountType === "product_based";
    const rawSiteStr = String(purchaseForm.siteId || "");
    const isWhPo = rawSiteStr.startsWith("wh:");
    const sId = isWhPo
      ? Number(rawSiteStr.slice(3)) || data.warehouses?.[0]?.id || 1
      : Number(rawSiteStr) ||
      (isProduct ? data.shops?.[0]?.id || data.warehouses?.[0]?.id : data.sites[0]?.id) ||
      1;
    const targetLoc = isWhPo
      ? (data.warehouses || []).find((w) => w.id === sId)
      : isProduct
        ? (data.shops || []).find((s) => s.id === sId) || (data.warehouses || []).find((w) => w.id === sId)
        : data.sites.find((s) => s.id === sId);

    const restockId = restockOpts?.itemId && restockOpts.itemId > 0 ? restockOpts.itemId : undefined;
    const restockQty = restockOpts?.qty && restockOpts.qty > 0 ? restockOpts.qty : undefined;
    const restockNow = Boolean(
      restockOpts?.autoRestock && restockId && restockQty && purchaseForm.deliveryStatus === "delivered"
    );

    const newPurchase = {
      id: Date.now(),
      siteId: sId,
      siteName: targetLoc?.name || (isProduct ? "Main Shop / Godown" : "Main Site"),
      poNumber: purchaseForm.poNumber,
      vendorName: purchaseForm.vendorName || (isProduct ? "Approved Supplier" : "Approved Vendor"),
      vendorGstin: purchaseForm.vendorGstin || "07AAACS1234F1Z5",
      itemsSummary: purchaseForm.itemsSummary || "Materials supplied",
      totalAmount: Number(purchaseForm.totalAmount) || 0,
      paymentStatus: purchaseForm.paymentStatus,
      deliveryStatus: purchaseForm.deliveryStatus,
      restockItemId: restockOpts?.autoRestock ? restockId : undefined,
      restockQuantity: restockOpts?.autoRestock ? restockQty : undefined,
      restocked: restockNow,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: [newPurchase, ...prev.purchases],
      inventory: restockNow && restockId && restockQty
        ? prev.inventory.map((item) => {
          if (item.id !== restockId) return item;
          const nextQty = item.currentStock + restockQty;
          return {
            ...item,
            currentStock: nextQty,
            status: computeStockStatus(nextQty, item.minThreshold),
          };
        })
        : prev.inventory,
    }));
    setPurchaseForm({ siteId: "", poNumber: "", vendorName: "", vendorGstin: "", itemsSummary: "", totalAmount: "", paymentStatus: "pending", deliveryStatus: "ordered" });
    setModalOpen("none");
    if (restockNow && restockQty) {
      showToast(`PO ${newPurchase.poNumber} saved & +${restockQty} added to stock!`);
    }
    triggerMotionConfirm("saved", "PURCHASE ORDER SAVED", `PO ${newPurchase.poNumber} saved & synced`);
  };

  const handleCreateStaff = (e: React.FormEvent, onboardingOpts?: StaffOnboardingSubmitOpts) => {
    e.preventDefault();
    if (!staffForm.name) return;
    const isProductAcc = data.businessProfile?.accountType === "product_based";
    const pool = isProductAcc
      ? [...(data.shops || []), ...(data.warehouses || []), ...data.sites]
      : data.sites;
    const sId = Number(staffForm.siteId) || pool[0]?.id || 1;
    const targetSite = pool.find((s) => s.id === sId);
    const resolvedSiteName =
      targetSite?.name || (isProductAcc ? data.businessProfile?.companyName || "Main Branch" : "Main Site");

    let createdUser: UserAccount | null = null;
    if (
      onboardingOpts?.grantCrmLogin &&
      currentUser?.role === "owner" &&
      onboardingOpts.loginUsername &&
      onboardingOpts.loginPassword
    ) {
      const uname = onboardingOpts.loginUsername.trim();
      const dup = (data.users || []).some((u) => u.username.toLowerCase() === uname.toLowerCase());
      if (!dup) {
        createdUser = {
          id: Date.now() + 1,
          name: staffForm.name.trim(),
          username: uname,
          password: onboardingOpts.loginPassword,
          role: onboardingOpts.loginRole || "site_engineer",
          assignedSite: resolvedSiteName,
          phone: staffForm.phone.trim() || "+91 98000 00000",
          status: "active",
          createdAt: todayIsoDate,
        };
      }
    }

    const cl = onboardingOpts?.onboardingChecklist || {
      idVerified: false,
      bankKycAdded: false,
      siteInductionDone: false,
      safetyGearIssued: false,
      crmLoginGranted: Boolean(createdUser),
    };
    if (createdUser) cl.crmLoginGranted = true;
    const isComplete =
      staffForm.roleType === "monthly_staff"
        ? cl.idVerified && cl.bankKycAdded && cl.siteInductionDone && cl.safetyGearIssued && cl.crmLoginGranted
        : cl.idVerified && cl.bankKycAdded && cl.siteInductionDone && cl.safetyGearIssued;

    const newStaff: MockState["staff"][number] = {
      id: Date.now(),
      siteId: sId,
      siteName: resolvedSiteName,
      name: staffForm.name.trim(),
      roleType: staffForm.roleType,
      trade: staffForm.trade || (isProductAcc ? "Counter / Helper" : "Mason"),
      phone: staffForm.phone || "+91 98000 00000",
      employeeCode: onboardingOpts?.employeeCode || `EMP-${101 + data.staff.length}`,
      joiningDate: onboardingOpts?.joiningDate || todayIsoDate,
      ...(onboardingOpts?.email ? { email: onboardingOpts.email } : {}),
      ...(onboardingOpts?.emergencyPhone ? { emergencyPhone: onboardingOpts.emergencyPhone } : {}),
      ...(onboardingOpts?.department ? { department: onboardingOpts.department } : {}),
      ...(onboardingOpts?.reportingTo ? { reportingTo: onboardingOpts.reportingTo } : {}),
      ...(onboardingOpts?.idProofType ? { idProofType: onboardingOpts.idProofType } : {}),
      ...(onboardingOpts?.idProofLast4 ? { idProofLast4: onboardingOpts.idProofLast4 } : {}),
      ...(onboardingOpts?.panNumber ? { panNumber: onboardingOpts.panNumber } : {}),
      ...(onboardingOpts?.bankAccount ? { bankAccount: onboardingOpts.bankAccount } : {}),
      ...(onboardingOpts?.ifscCode ? { ifscCode: onboardingOpts.ifscCode } : {}),
      ...(onboardingOpts?.pfUan ? { pfUan: onboardingOpts.pfUan } : {}),
      onboardingChecklist: cl,
      onboardingStatus: isComplete ? "completed" : "in_progress",
      ...(createdUser ? { linkedUserId: createdUser.id } : {}),
      salaryType: isSimpleMode ? staffForm.salaryType : (staffForm.roleType === "monthly_staff" ? "monthly" : "daily_wage"),
      ...(isSimpleMode && staffForm.salaryType === "theka"
        ? Number(staffForm.thekaAmount) > 0
          ? {
              thekaAmount: 0,
              thekaEntries: [
                {
                  id: Date.now() + 2,
                  thekaNo: "THK-001",
                  date: onboardingOpts?.joiningDate || todayIsoDate,
                  description: staffForm.thekaTitle.trim() || "First Theka / Kaam",
                  amount: Math.abs(Number(staffForm.thekaAmount)),
                  status: "active" as const,
                },
              ],
            }
          : { thekaAmount: 0, thekaEntries: [] }
        : {}),
      dailyWage: (isSimpleMode ? staffForm.salaryType === "daily_wage" : staffForm.roleType !== "monthly_staff") && staffForm.dailyWage ? Number(staffForm.dailyWage) : undefined,
      monthlySalary: (isSimpleMode ? staffForm.salaryType === "monthly" : staffForm.roleType === "monthly_staff") && staffForm.monthlySalary ? Number(staffForm.monthlySalary) : undefined,
      attendanceToday: "unmarked" as const,
      attendanceLog: {},
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: [newStaff, ...prev.staff],
      ...(createdUser ? { users: [...(prev.users || [defaultOwnerAccount]), createdUser] } : {}),
    }));
    setStaffForm({
      siteId: "",
      name: "",
      roleType: "daily_labor",
      salaryType: "daily_wage",
      trade: isProductAcc ? "Counter / Helper" : "Mason",
      phone: "",
      dailyWage: "",
      monthlySalary: "",
      thekaTitle: "",
      thekaAmount: "",
    });
    setModalOpen("none");
    showToast(
      createdUser
        ? `${newStaff.name} onboarded + Application login (${createdUser.username}) created!`
        : `${newStaff.name} (${newStaff.employeeCode}) registered! Mark today's attendance when ready.`
    );
  };

  const handleUpdateStaffOnboarding = (staffId: number, patch: StaffOnboardingUpdatePatch) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const cl = patch.onboardingChecklist;
        const done =
          st.roleType === "monthly_staff"
            ? cl.idVerified && cl.bankKycAdded && cl.siteInductionDone && cl.safetyGearIssued && cl.crmLoginGranted
            : cl.idVerified && cl.bankKycAdded && cl.siteInductionDone && cl.safetyGearIssued;
        return {
          ...st,
          ...patch,
          onboardingChecklist: cl,
          onboardingStatus: done ? ("completed" as const) : ("in_progress" as const),
        };
      }),
    }));
    showToast("Employee onboarding checklist & KYC saved!");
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

  const handleUpdateVendor = (vendorId: number, patch: VendorUpdatePatch) => {
    const cleanName = patch.name.trim();
    if (!cleanName) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      vendors: prev.vendors.map((v) =>
        v.id === vendorId ? { ...v, ...patch, name: cleanName } : v
      ),
    }));
    showToast(`Vendor "${cleanName}" updated!`);
  };

  const handleDeleteVendor = (vendorId: number, name: string) => {
    if (userRole !== "owner") {
      showToast("Only the Owner can delete vendors.");
      return;
    }
    if (!confirm(`Delete vendor "${name}"?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      vendors: prev.vendors.filter((v) => v.id !== vendorId),
    }));
    showToast(`Vendor "${name}" deleted.`);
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

  const handleUpdateTenderStatus = (
    tenderId: number,
    nextStatus: MockState["tenders"][number]["status"]
  ) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      tenders: prev.tenders.map((t) => (t.id === tenderId ? { ...t, status: nextStatus } : t)),
    }));
    showToast(`Tender status updated to "${nextStatus.replace("_", " ")}".`);
  };

  const handleConvertTenderToSite = (tender: MockState["tenders"][number]) => {
    const newSite = {
      id: Date.now(),
      name: tender.title,
      code: tender.tenderNumber.slice(0, 12).toUpperCase() || `TND-${Math.floor(100 + Math.random() * 900)}`,
      clientName: tender.authority || "Tender Client",
      location: "Project Site",
      city: data.businessProfile?.city || "Delhi NCR",
      state: data.businessProfile?.state || "India",
      budget: tender.estimatedValue || 1000000,
      spent: 0,
      status: "in_progress" as const,
      progressPercent: 5,
      managerName: data.businessProfile?.ownerName || "Project Lead",
      activeLabor: 0,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sites: [newSite, ...prev.sites],
      tenders: prev.tenders.map((t) => (t.id === tender.id ? { ...t, status: "awarded" as const } : t)),
    }));
    setActiveView("sites");
    triggerMotionConfirm("saved", "TENDER CONVERTED TO SITE", `${newSite.name} is now active in Sites`);
  };

  const handleDeleteTender = (tenderId: number, title: string) => {
    if (!confirm(`Delete tender "${title}"?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      tenders: prev.tenders.filter((t) => t.id !== tenderId),
    }));
    showToast(`Tender "${title}" deleted.`);
  };

  const handleUpdateTender = (tenderId: number, patch: TenderUpdatePatch) => {
    const cleanTitle = patch.title.trim();
    if (!cleanTitle) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      tenders: prev.tenders.map((t) =>
        t.id === tenderId ? { ...t, ...patch, title: cleanTitle } : t
      ),
    }));
    showToast(`Tender "${cleanTitle}" updated!`);
  };

  const handleAddStaffAdvance = (staffId: number, delta: number, reset = false) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const nextAdv = reset ? 0 : Math.max(0, (st.advancePaid || 0) + delta);
        const nextPayments = reset
          ? (st.salaryPayments || []).filter((p) => p.type !== "kharch")
          : delta > 0
            ? [
                {
                  id: Date.now(),
                  date: todayIsoDate,
                  type: "kharch" as const,
                  amount: Math.abs(delta),
                  paymentMode: "CASH" as const,
                  note: isSimpleMode ? "Kharchi / Advance" : "Salary Advance",
                },
                ...(st.salaryPayments || []),
              ]
            : st.salaryPayments;
        return { ...st, advancePaid: nextAdv, salaryPayments: nextPayments };
      }),
    }));
    showToast(
      reset
        ? "Staff advance cleared."
        : isSimpleMode
          ? `Recorded ₹${Math.abs(delta).toLocaleString("en-IN")} advance (Kharchi).`
          : `Recorded ₹${Math.abs(delta).toLocaleString("en-IN")} staff advance.`
    );
  };

  const handleAddStaffOvertime = (staffId: number, delta: number, reset = false) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const nextOt = reset ? 0 : Math.max(0, (st.overtimePay || 0) + delta);
        const nextPayments = reset
          ? (st.salaryPayments || []).filter((p) => p.type !== "overtime")
          : delta > 0
            ? [
                {
                  id: Date.now(),
                  date: todayIsoDate,
                  type: "overtime" as const,
                  amount: Math.abs(delta),
                  paymentMode: "CASH" as const,
                  note: isSimpleMode ? "Overtime / Bhatta" : "Overtime Pay",
                },
                ...(st.salaryPayments || []),
              ]
            : st.salaryPayments;
        return { ...st, overtimePay: nextOt, salaryPayments: nextPayments };
      }),
    }));
    showToast(
      reset
        ? "Overtime cleared."
        : isSimpleMode
          ? `Added +₹${Math.abs(delta).toLocaleString("en-IN")} Overtime / Bhatta.`
          : `Added +₹${Math.abs(delta).toLocaleString("en-IN")} overtime pay.`
    );
  };

  const handleRecordStaffPayment = (
    staffId: number,
    payload: {
      type: "salary" | "kharch" | "overtime";
      amount: number;
      paymentMode: "CASH" | "UPI" | "BANK";
      note?: string;
      date?: string;
      thekaId?: number;
    }
  ) => {
    const amt = Math.abs(Number(payload.amount) || 0);
    if (amt <= 0) return;
    const target = dataRef.current.staff.find((st) => st.id === staffId);
    const entryDate = payload.date && /^\d{4}-\d{2}-\d{2}$/.test(payload.date) ? payload.date : todayIsoDate;
    const entry = {
      id: Date.now(),
      date: entryDate,
      type: payload.type,
      amount: amt,
      paymentMode: payload.paymentMode,
      ...(payload.thekaId ? { thekaId: payload.thekaId } : {}),
      note:
        payload.note?.trim() ||
        (payload.type === "kharch"
          ? "Kharch / Advance"
          : payload.type === "overtime"
            ? "Overtime / Bonus"
            : "Salary Payout"),
    };
    let updatedTarget: MockState["staff"][0] | null = null;
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        updatedTarget = {
          ...st,
          advancePaid: payload.type === "kharch" ? (st.advancePaid || 0) + amt : st.advancePaid,
          overtimePay: payload.type === "overtime" ? (st.overtimePay || 0) + amt : st.overtimePay,
          salaryPaid: payload.type === "salary" ? (st.salaryPaid || 0) + amt : st.salaryPaid,
          salaryPayments: [entry, ...(st.salaryPayments || [])],
        };
        return updatedTarget;
      }),
    }));
    if (selectedStaffForPayslip?.id === staffId && updatedTarget) {
      setSelectedStaffForPayslip(updatedTarget);
    }
    const lbl =
      payload.type === "kharch" ? "Kharch / Advance" : payload.type === "overtime" ? "Overtime" : "Salary Payment";
    showToast(`Recorded ₹${amt.toLocaleString("en-IN")} ${lbl} (${payload.paymentMode}) for ${target?.name || "Staff"}!`);
    triggerMotionConfirm(
      "saved",
      lbl.toUpperCase() + " SAVED",
      `₹${amt.toLocaleString("en-IN")} via ${payload.paymentMode} • ${target?.name || "Staff"}`
    );
  };

  const handleDeleteStaffPayment = (staffId: number, paymentId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const target = (st.salaryPayments || []).find((p) => p.id === paymentId);
        if (!target) return st;
        return {
          ...st,
          advancePaid:
            target.type === "kharch" ? Math.max(0, (st.advancePaid || 0) - target.amount) : st.advancePaid,
          overtimePay:
            target.type === "overtime" ? Math.max(0, (st.overtimePay || 0) - target.amount) : st.overtimePay,
          salaryPaid:
            target.type === "salary" ? Math.max(0, (st.salaryPaid || 0) - target.amount) : st.salaryPaid,
          salaryPayments: (st.salaryPayments || []).filter((p) => p.id !== paymentId),
        };
      }),
    }));
    showToast("Payment / Kharch entry removed.");
  };

  const handleAddStaffTheka = (
    staffId: number,
    description: string,
    amount: number,
    reset = false,
    date?: string
  ) => {
    if (!isSimpleMode) return;
    const entryDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayIsoDate;
    let createdThekaNo = "";
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        if (reset) {
          return { ...st, thekaAmount: 0, thekaEntries: [], thekaTitle: undefined };
        }
        createdThekaNo = getNextThekaNo(st);
        const entry = {
          id: Date.now(),
          thekaNo: createdThekaNo,
          date: entryDate,
          description: description.trim() || "New Theka / Kaam",
          amount: Math.abs(amount),
          status: "active" as const,
        };
        return {
          ...st,
          salaryType: "theka" as const,
          thekaEntries: [entry, ...(st.thekaEntries || [])],
        };
      }),
    }));
    showToast(
      reset
        ? "Theka entries cleared."
        : `Naya Theka ${createdThekaNo} joda gaya (${entryDate}): ${description || "New Kaam"} (₹${Math.abs(amount).toLocaleString("en-IN")})`
    );
  };

  const handleToggleThekaStatus = (staffId: number, thekaId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        return {
          ...st,
          thekaEntries: (st.thekaEntries || []).map((t) =>
            t.id === thekaId
              ? { ...t, status: t.status === "completed" ? ("active" as const) : ("completed" as const) }
              : t
          ),
        };
      }),
    }));
    showToast("Theka status updated.");
  };

  const handleAssignPaymentTheka = (staffId: number, paymentId: number, thekaId: number | undefined) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        return {
          ...st,
          salaryPayments: (st.salaryPayments || []).map((p) =>
            p.id === paymentId ? { ...p, thekaId } : p
          ),
        };
      }),
    }));
    showToast(thekaId ? "Payment linked to selected Theka!" : "Payment moved to General account.");
  };

  const handleDeleteStaffTheka = (staffId: number, thekaId: number) => {
    if (!confirm("Delete this Theka entry? Any linked payment/kharch records will be kept as general account entries.")) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        return {
          ...st,
          thekaEntries: (st.thekaEntries || []).filter((t) => t.id !== thekaId),
          salaryPayments: (st.salaryPayments || []).map((p) =>
            p.thekaId === thekaId ? { ...p, thekaId: undefined } : p
          ),
        };
      }),
    }));
    showToast("Theka entry deleted.");
  };

  const handleMarkAllPresentToday = (scopedStaffIds: number[], dateKey = todayIsoDate) => {
    if (scopedStaffIds.length === 0) return;
    const idSet = new Set(scopedStaffIds);
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) =>
        idSet.has(st.id)
          ? {
            ...st,
            attendanceToday: dateKey === todayIsoDate ? ("present" as const) : st.attendanceToday,
            attendanceLog: { ...(st.attendanceLog || {}), [dateKey]: "present" as const },
          }
          : st
      ),
    }));
    showToast(
      `Marked ${scopedStaffIds.length} staff Present for ${dateKey === todayIsoDate ? "today" : dateKey}!`
    );
  };

  const handleFillUnmarkedMonthPresent = (staffId: number, yearMonth = currentYearMonth) => {
    const [yrStr, moStr] = yearMonth.split("-");
    const daysCount = new Date(Number(yrStr) || 2026, Number(moStr) || 12, 0).getDate();
    const cutoffDay = yearMonth === currentYearMonth ? currentDayOfMonth : daysCount;
    let filled = 0;
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const nextLog = { ...(st.attendanceLog || {}) };
        for (let d = 1; d <= cutoffDay; d++) {
          const dKey = `${yearMonth}-${String(d).padStart(2, "0")}`;
          if (!nextLog[dKey]) {
            nextLog[dKey] = "present";
            filled += 1;
          }
        }
        return {
          ...st,
          attendanceToday: yearMonth === currentYearMonth ? nextLog[todayIsoDate] || "unmarked" : st.attendanceToday,
          attendanceLog: nextLog,
        };
      }),
    }));
    showToast(filled > 0 ? `Filled ${filled} unmarked past days as Present (${yearMonth}).` : "All past days are already marked.");
  };

  const handleDeleteStaff = (staffId: number, staffName: string) => {
    if (!confirm(`Remove "${staffName}" from Staff & Attendance?`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      staff: prev.staff.filter((st) => st.id !== staffId),
    }));
    showToast(`Removed "${staffName}".`);
  };

  const handleCreateSiteVariation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!varTitle.trim()) return;
    const pickedSiteId = Number(varSiteId) || (activeServiceSite?.id || data.sites[0]?.id || 1);
    const targetSite = data.sites.find((s) => s.id === pickedSiteId);
    const newItem = {
      id: Date.now(),
      siteId: pickedSiteId,
      siteName: targetSite?.name || "Main Site",
      kind: varKind,
      title: varTitle.trim(),
      amount: varKind === "extra_work" ? Math.max(0, Number(varAmount) || 0) : 0,
      status: "pending" as const,
      date: todayIsoDate,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      siteVariations: [newItem, ...(prev.siteVariations || [])],
    }));
    setVarTitle("");
    setVarAmount("");
    showToast(varKind === "extra_work" ? "Extra work variation logged!" : "Snag / site task logged!");
  };

  const handleToggleVariationDone = (id: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      siteVariations: (prev.siteVariations || []).map((v) =>
        v.id === id ? { ...v, status: v.status === "done" ? ("pending" as const) : ("done" as const) } : v
      ),
    }));
  };

  const handleBillVariationToClient = (item: NonNullable<MockState["siteVariations"]>[number]) => {
    const matchedSite = data.sites.find((s) => s.id === item.siteId || s.name === item.siteName);
    const invNo = `VAR-${Math.floor(1000 + Math.random() * 9000)}`;
    const total = Math.max(0, item.amount || 0);
    if (total <= 0) {
      showToast("Enter a ₹ amount on Extra Work before billing.");
      return;
    }
    const tax = isSimpleMode ? 0 : Math.round(total * (18 / 118));
    const newSale = {
      id: Date.now(),
      siteId: matchedSite?.id || item.siteId || 1,
      siteName: matchedSite?.name || item.siteName,
      invoiceNumber: invNo,
      clientName: matchedSite?.clientName || `${item.siteName} (Extra Work)`,
      amount: total - tax,
      taxGst: tax,
      totalAmount: total,
      paymentStatus: "unpaid" as const,
      dueDate: todayIsoDate,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      sales: [newSale, ...prev.sales],
      siteVariations: (prev.siteVariations || []).map((v) =>
        v.id === item.id ? { ...v, status: "billed" as const } : v
      ),
    }));
    showToast(`Billed Extra Work (${item.title}) → ${invNo}!`);
    triggerMotionConfirm("saved", "EXTRA WORK BILLED", `${invNo} • ₹${total.toLocaleString("en-IN")} added to Client Ledger`);
  };

  const handleDeleteVariation = (id: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      siteVariations: (prev.siteVariations || []).filter((v) => v.id !== id),
    }));
  };

  const handleOpenDprModal = (siteIdParam?: number) => {
    const pickedId = siteIdParam || activeServiceSite?.id || data.sites[0]?.id || 1;
    const pickedSite = data.sites.find((s) => s.id === pickedId);
    const presentTodayOnSite = data.staff.filter(
      (st) =>
        (st.siteId === pickedId || (pickedSite && st.siteName === pickedSite.name)) &&
        getStaffDayStatus(st, currentDayOfMonth) === "present"
    ).length;
    setDprForm((prev) => ({
      ...prev,
      siteId: String(pickedId),
      date: todayIsoDate,
      laborCount: presentTodayOnSite > 0 ? String(presentTodayOnSite) : prev.laborCount || "",
      engineerName: currentUser?.name || prev.engineerName || "Site Engineer",
    }));
    setModalOpen("dpr");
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
      laborCount: dprForm.laborCount.trim() !== "" ? Math.max(0, Number(dprForm.laborCount) || 0) : (isSimpleMode ? 25 : 0),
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
    showToast(`Saved Daily Progress Report for ${targetSite?.name || "Main Site"}.`);
  };

  const handleApproveDpr = (reportId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      dailyReports: prev.dailyReports.map((r) =>
        r.id === reportId ? { ...r, approvalStatus: "approved" as const } : r
      ),
    }));
    showToast("Daily Progress Report verified & approved!");
  };

  const handleUpdateDpr = (reportId: number, patch: DprEditPatch) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      dailyReports: prev.dailyReports.map((r) =>
        r.id === reportId
          ? {
            ...r,
            date: patch.date || r.date,
            weather: patch.weather || r.weather,
            laborCount: Math.max(0, Number(patch.laborCount) || 0),
            machineryActive: patch.machineryActive.trim() || "None",
            workCompleted: patch.workCompleted.trim() || r.workCompleted,
            blockers: patch.blockers.trim(),
            engineerName: patch.engineerName.trim() || r.engineerName,
            approvalStatus: patch.approvalStatus,
          }
          : r
      ),
    }));
    showToast("Updated Daily Progress Report.");
  };

  const handleDeleteDpr = (reportId: number) => {
    if (!confirm("Delete this Daily Progress Report permanently?")) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      dailyReports: prev.dailyReports.filter((r) => r.id !== reportId),
    }));
    showToast("Daily Progress Report deleted.");
  };

  const handleConvertDprBlockerToSnag = (siteId: number, siteName: string, blockerText: string) => {
    const newItem = {
      id: Date.now(),
      siteId: siteId || 1,
      siteName: siteName || "Main Site",
      kind: "snag_task" as const,
      title: `DPR Blocker: ${blockerText.trim()}`,
      amount: 0,
      status: "pending" as const,
      date: todayIsoDate,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      siteVariations: [newItem, ...(prev.siteVariations || [])],
    }));
    showToast(`Added blocker to Snag Punch-List for "${siteName}".`);
  };

  // Warehouse & Accounting Handlers
  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.itemName || !transferForm.quantity) return;
    const transferQty = Number(transferForm.quantity) || 10;
    const newTransfer = {
      id: Date.now(),
      transferNo: `MTN-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      fromLocation: transferForm.fromLocation,
      toLocation: transferForm.toLocation,
      itemName: transferForm.itemName,
      quantity: transferQty,
      unit: transferForm.unit,
      transferDate: new Date().toISOString().split("T")[0],
      status: "in_transit" as const,
      vehicleNo: transferForm.vehicleNo,
      challanNo: transferForm.challanNo,
      driverPhone: "+91 98711 00991",
    };
    let deductedFromSource = false;
    updateStateAndPersist((prev) => {
      const { nextInventory, matchedItem } = adjustInventoryStockByMatch(
        prev.inventory,
        transferForm.itemName,
        transferForm.fromLocation,
        -transferQty
      );
      deductedFromSource = Boolean(matchedItem);
      return {
        ...prev,
        inventory: nextInventory,
        stockTransfers: [newTransfer, ...(prev.stockTransfers || [])],
      };
    });
    showToast(
      deductedFromSource
        ? `MTN ${newTransfer.transferNo} dispatched (${transferQty} ${transferForm.unit}) — source stock updated!`
        : `MTN ${newTransfer.transferNo} dispatched & marked In Transit!`
    );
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

  const adjustInventoryStockByMatch = (
    inventory: MockState["inventory"],
    itemName: string,
    locationHint: string,
    deltaQty: number
  ) => {
    const needle = itemName.trim().toLowerCase();
    const locNeedle = locationHint.trim().toLowerCase();
    if (!needle || !deltaQty) return { nextInventory: inventory, matchedItem: null as MockState["inventory"][number] | null };
    const exactLocMatch = inventory.find(
      (i) =>
        (i.name.toLowerCase().includes(needle) || needle.includes(i.name.toLowerCase())) &&
        locNeedle &&
        ((i.siteName || "").toLowerCase().includes(locNeedle) || (i.warehouseName || "").toLowerCase().includes(locNeedle))
    );
    const targetItem =
      exactLocMatch ||
      inventory.find((i) => i.name.toLowerCase().includes(needle) || needle.includes(i.name.toLowerCase())) ||
      null;
    if (!targetItem) return { nextInventory: inventory, matchedItem: null };
    const nextInventory = inventory.map((item) => {
      if (item.id !== targetItem.id) return item;
      const nextQty = Math.max(0, item.currentStock + deltaQty);
      return {
        ...item,
        currentStock: nextQty,
        status: computeStockStatus(nextQty, item.minThreshold),
      };
    });
    const updatedItem = nextInventory.find((i) => i.id === targetItem.id) || targetItem;
    return { nextInventory, matchedItem: updatedItem };
  };

  const handleReceiveTransfer = (transferId: number) => {
    let feedbackMsg = "Material transfer marked received.";
    updateStateAndPersist((prev) => {
      const target = (prev.stockTransfers || []).find((t) => t.id === transferId);
      if (!target) return prev;
      const { nextInventory, matchedItem } = adjustInventoryStockByMatch(
        prev.inventory,
        target.itemName,
        target.toLocation,
        target.quantity
      );
      if (matchedItem) {
        feedbackMsg = `${target.transferNo} received • +${target.quantity} ${target.unit} added to ${matchedItem.name}.`;
      }
      return {
        ...prev,
        inventory: nextInventory,
        stockTransfers: (prev.stockTransfers || []).map((t) =>
          t.id === transferId ? { ...t, status: "received" as const } : t
        ),
      };
    });
    showToast(feedbackMsg);
  };

  const handleCreateGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grnForm.itemName || !grnForm.quantity) return;
    const qty = Number(grnForm.quantity) || 1;
    const newGrn = {
      id: Date.now(),
      grnNo: `GRN-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      poNumber: grnForm.poNumber,
      vendorName: grnForm.vendorName,
      destination: grnForm.destination,
      itemName: grnForm.itemName,
      quantity: qty,
      unit: grnForm.unit,
      date: new Date().toISOString().split("T")[0],
      qcStatus: grnForm.qcStatus,
      receivedBy: userRole === "owner" ? (currentUser?.name || "Owner") : "Store In-Charge",
      invoiceNo: grnForm.invoiceNo,
    };
    let grnFeedback = `${newGrn.grnNo} logged (${newGrn.qcStatus.toUpperCase()}).`;
    updateStateAndPersist((prev) => {
      const poMatch = (grnForm.poNumber || "").trim().toLowerCase();
      const stockSync =
        grnForm.qcStatus === "passed"
          ? adjustInventoryStockByMatch(prev.inventory, grnForm.itemName, grnForm.destination, qty)
          : { nextInventory: prev.inventory, matchedItem: null };
      if (stockSync.matchedItem) {
        grnFeedback = `${newGrn.grnNo} QC passed • +${qty} ${grnForm.unit} added to ${stockSync.matchedItem.name}.`;
      }
      return {
        ...prev,
        goodsReceiptNotes: [newGrn, ...(prev.goodsReceiptNotes || [])],
        inventory: stockSync.nextInventory,
        purchases:
          grnForm.qcStatus === "passed" && poMatch
            ? prev.purchases.map((po) =>
              po.poNumber.toLowerCase() === poMatch
                ? { ...po, deliveryStatus: "delivered" as const }
                : po
            )
            : prev.purchases,
      };
    });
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
    showToast(grnFeedback);
  };

  const handleUpdateGrnQcStatus = (grnId: number, nextStatus: "passed" | "conditional" | "rejected") => {
    let feedback = `GRN updated to ${nextStatus.toUpperCase()}.`;
    updateStateAndPersist((prev) => {
      const target = (prev.goodsReceiptNotes || []).find((g) => g.id === grnId);
      if (!target || target.qcStatus === nextStatus) return prev;
      let nextInventory = prev.inventory;
      let nextPurchases = prev.purchases;
      if (target.qcStatus !== "passed" && nextStatus === "passed") {
        const res = adjustInventoryStockByMatch(prev.inventory, target.itemName, target.destination, target.quantity);
        nextInventory = res.nextInventory;
        const poMatch = (target.poNumber || "").trim().toLowerCase();
        if (poMatch) {
          nextPurchases = prev.purchases.map((po) =>
            po.poNumber.toLowerCase() === poMatch ? { ...po, deliveryStatus: "delivered" as const } : po
          );
        }
        feedback = res.matchedItem
          ? `${target.grnNo} QC passed • +${target.quantity} ${target.unit} added to ${res.matchedItem.name}.`
          : `${target.grnNo} marked QC Passed!`;
      }
      return {
        ...prev,
        inventory: nextInventory,
        purchases: nextPurchases,
        goodsReceiptNotes: (prev.goodsReceiptNotes || []).map((g) =>
          g.id === grnId ? { ...g, qcStatus: nextStatus } : g
        ),
      };
    });
    showToast(feedback);
  };

  const handleCreateIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.itemName || !issueForm.quantity) return;
    const qty = Number(issueForm.quantity) || 10;
    const newIssue = {
      id: Date.now(),
      misNo: `MIS-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
      location: issueForm.location,
      contractorOrGang: issueForm.contractorOrGang,
      workPackage: issueForm.workPackage,
      itemName: issueForm.itemName,
      quantity: qty,
      unit: issueForm.unit,
      date: new Date().toISOString().split("T")[0],
      issuedBy: userRole === "owner" ? (currentUser?.name || "Owner") : "Site Store Lead",
    };
    let issueFeedback = `${newIssue.misNo} issued (${qty} ${issueForm.unit}).`;
    updateStateAndPersist((prev) => {
      const { nextInventory, matchedItem } = adjustInventoryStockByMatch(
        prev.inventory,
        issueForm.itemName,
        issueForm.location,
        -qty
      );
      if (matchedItem) {
        issueFeedback = `${newIssue.misNo} issued • ${matchedItem.name} balance: ${matchedItem.currentStock} ${matchedItem.unit}.`;
      }
      return {
        ...prev,
        materialIssues: [newIssue, ...(prev.materialIssues || [])],
        inventory: nextInventory,
      };
    });
    setIssueForm({
      location: "CyberCity Site Store & Shed",
      contractorOrGang: "Shree Ganesh Civil Subcontractors",
      workPackage: "4th Floor Structural Slab Pour",
      itemName: "UltraTech Super Cement (53 Grade)",
      quantity: "",
      unit: "Bags",
    });
    setModalOpen("none");
    showToast(issueFeedback);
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
    setShowVoucherAddForm(false);
    setModalOpen("none");
    showToast(`Posted voucher ${newVoucher.voucherNo} to Day Book.`);
  };

  const handleCreateTdsRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const billAmt = Number(tdsForm.billAmount) || 0;
    const rate = Number(tdsForm.tdsRatePct) || 0;
    if (!tdsForm.partyName.trim() || billAmt <= 0) {
      showToast("Enter contractor/party name and bill amount.");
      return;
    }
    const tdsAmt = Math.round((billAmt * rate) / 100);
    const newTds: MockState["tdsRecords"][number] = {
      id: Date.now(),
      section: tdsForm.section,
      partyName: tdsForm.partyName.trim(),
      pan: (tdsForm.pan || "PENDINGPAN").trim().toUpperCase(),
      billAmount: billAmt,
      tdsRatePct: rate,
      tdsAmount: tdsAmt,
      status: "deducted",
      date: todayIsoDate,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      tdsRecords: [newTds, ...(prev.tdsRecords || [])],
    }));
    setTdsForm({ section: "194C", partyName: "", pan: "", billAmount: "", tdsRatePct: "2" });
    setShowTdsAddForm(false);
    showToast(`TDS ₹${tdsAmt.toLocaleString("en-IN")} recorded under Section ${newTds.section}.`);
  };

  const handleMarkTdsDeposited = (tdsId: number) => {
    updateStateAndPersist((prev) => ({
      ...prev,
      tdsRecords: (prev.tdsRecords || []).map((rec) =>
        rec.id === tdsId
          ? {
            ...rec,
            status: "deposited",
            challanBSR: rec.challanBSR || `ITNS-281/${todayIsoDate.replace(/-/g, "").slice(2)}`,
          }
          : rec
      ),
    }));
    showToast("TDS marked as deposited to Government Challan (ITNS-281).");
  };

  const exportDayBookCSV = () => {
    const res = exportDayBookCsv(data);
    if (!res) {
      showToast("No journal vouchers available to export.");
      return;
    }
    showToast(`Exported ${res.exportedCount} Day Book vouchers to CSV.`);
  };

  // Shops, Manufacturing Units & POS Counter Handlers
  const handleOpenCreateShop = () => {
    setShopForm({
      editingId: null,
      name: "",
      code: "",
      branchType: isMfgFocused ? "manufacturing_unit" : "retail_shop",
      location: "",
      city: "",
      managerName: "",
      phone: "",
      monthlyTurnover: "",
    });
    setModalOpen("shop");
  };

  const handleOpenEditShop = (shp: MockState["shops"][number]) => {
    setShopForm({
      editingId: shp.id,
      name: shp.name,
      code: shp.code,
      branchType: shp.branchType || "retail_shop",
      location: shp.location,
      city: shp.city,
      managerName: shp.managerName,
      phone: shp.phone,
      monthlyTurnover: String(shp.monthlyTurnoverInr || ""),
    });
    setModalOpen("shop");
  };

  const handleDeleteShop = (shopId: number, shopName: string) => {
    if (!confirm(`Delete branch "${shopName}"? Existing sales records remain safely saved.`)) return;
    updateStateAndPersist((prev) => ({
      ...prev,
      shops: (prev.shops || []).filter((s) => s.id !== shopId),
    }));
    showToast(`Removed "${shopName}".`);
  };

  const handleCreateShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm.name) return;
    const meta = getBranchMeta(shopForm.branchType);
    const branchPayload = {
      name: shopForm.name.trim(),
      code: shopForm.code.trim() || `${meta.codePrefix}-${Math.floor(100 + Math.random() * 900)}`,
      branchType: shopForm.branchType || ("retail_shop" as ShopBranchType),
      location: shopForm.location.trim() || (meta.isManufacturing ? "Industrial Area Unit" : "Main Road Depot"),
      city: shopForm.city.trim() || "Delhi NCR",
      managerName: shopForm.managerName.trim() || (meta.isManufacturing ? "Plant In-Charge" : "Counter Lead"),
      phone: shopForm.phone.trim() || "+91 98000 00000",
      monthlyTurnoverInr: Number(shopForm.monthlyTurnover) || 1500000,
      status: "active" as const,
    };
    const isEditing = Boolean(shopForm.editingId);
    updateStateAndPersist((prev) => ({
      ...prev,
      shops: isEditing
        ? (prev.shops || []).map((s) => (s.id === shopForm.editingId ? { ...s, ...branchPayload } : s))
        : [{ id: Date.now(), ...branchPayload }, ...(prev.shops || [])],
    }));
    setShopForm({
      editingId: null,
      name: "",
      code: "",
      branchType: "retail_shop",
      location: "",
      city: "",
      managerName: "",
      phone: "",
      monthlyTurnover: "",
    });
    setModalOpen("none");
    showToast(`${meta.shortLabel} "${branchPayload.name}" ${isEditing ? "updated" : "added"}!`);
    triggerMotionConfirm(
      "saved",
      `${meta.shortLabel.toUpperCase()} ${isEditing ? "UPDATED" : "ADDED"}`,
      `${branchPayload.name} (${branchPayload.code}) is live`
    );
  };

  const handleQuickCashOrUdhar = ({
    partyName,
    amount,
    entryType,
  }: {
    partyName: string;
    amount: number;
    entryType: "cash" | "upi" | "udhar" | "expense";
  }) => {
    const isProduct = data.businessProfile?.accountType === "product_based";
    const activeBranch = isProduct
      ? (selectedShopFilter !== "all"
        ? (data.shops || []).find((s) => s.id === selectedShopFilter)
        : (data.shops || [])[0])
      : (selectedSiteFilter !== "all"
        ? data.sites.find((s) => s.id === selectedSiteFilter)
        : data.sites[0]);
    const locId = activeBranch?.id || 1;
    const locName = activeBranch?.name || (isProduct ? "Main Shop" : "Main Site");
    const todayStr = new Date().toISOString().split("T")[0];
    if (entryType === "expense") {
      const cat = /rent/i.test(partyName)
        ? "Shop / Godown Rent"
        : /transport|tempo|freight|bhada/i.test(partyName)
          ? "Transport / Freight"
          : /elec|bijli|water/i.test(partyName)
            ? "Electricity & Water"
            : /salary|tea|chai|staff|diesel/i.test(partyName)
              ? "Staff Salary & Welfare"
              : "Other Petty Expense";
      const newExp = {
        id: Date.now(),
        title: partyName,
        category: cat,
        amount,
        paymentMode: "CASH" as const,
        date: todayStr,
        branchName: activeBranch?.name || (isProduct ? "Main Shop" : "Main Site"),
      };
      updateStateAndPersist((prev) => ({
        ...prev,
        expenses: [newExp, ...(prev.expenses || [])],
      }));
      showToast(`Expense logged: ${partyName} — ₹${amount.toLocaleString("en-IN")}`);
      triggerMotionConfirm("saved", "EXPENSE SAVED", `${partyName} • ₹${amount.toLocaleString("en-IN")} (Kharch)`);
      return;
    }
    if (entryType === "udhar") {
      const newSale = {
        id: Date.now(),
        siteId: locId,
        siteName: locName,
        invoiceNumber: `UDH-${Math.floor(1000 + Math.random() * 9000)}`,
        clientName: partyName,
        amount,
        taxGst: 0,
        totalAmount: amount,
        paymentStatus: "unpaid" as const,
        billDate: todayStr,
        dueDate: todayStr,
      };
      updateStateAndPersist((prev) => ({
        ...prev,
        sales: [newSale, ...prev.sales],
      }));
      showToast(`Credit saved: ${partyName} — ₹${amount.toLocaleString("en-IN")}`);
      triggerMotionConfirm("saved", "CREDIT SAVED", `${partyName} • ₹${amount.toLocaleString("en-IN")} (Lena Hai)`);
      return;
    }

    if (!isProduct) {
      const newPaidSale = {
        id: Date.now(),
        siteId: locId,
        siteName: locName,
        invoiceNumber: `RCP-${Math.floor(1000 + Math.random() * 9000)}`,
        clientName: partyName,
        amount,
        taxGst: 0,
        totalAmount: amount,
        paidAmount: amount,
        paymentStatus: "paid" as const,
        dueDate: todayStr,
      };
      updateStateAndPersist((prev) => ({
        ...prev,
        sales: [newPaidSale, ...prev.sales],
      }));
      showToast(`${entryType.toUpperCase()} received: ₹${amount.toLocaleString("en-IN")}`);
      triggerMotionConfirm("saved", `${entryType.toUpperCase()} RECEIVED`, `₹${amount.toLocaleString("en-IN")} from ${partyName}`);
      return;
    }

    const newPos = {
      id: Date.now(),
      shopId: locId,
      shopName: locName,
      billNumber: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: partyName,
      customerPhone: "",
      itemsSummary: `Quick ${entryType.toUpperCase()} Sale`,
      paymentMode: entryType.toUpperCase() as "CASH" | "UPI",
      taxGst: 0,
      totalAmount: amount,
      date: todayStr,
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      shopSales: [newPos, ...(prev.shopSales || [])],
    }));
    showToast(`${entryType.toUpperCase()} saved: ₹${amount.toLocaleString("en-IN")}`);
    triggerMotionConfirm("saved", `${entryType.toUpperCase()} RECEIVED`, `₹${amount.toLocaleString("en-IN")} saved to register`);
  };

  const handleCreateShopSale = (
    e: React.FormEvent,
    lineItems?: Array<{ inventoryItemId: number; name: string; quantity: number; unit: string; unitPrice: number }>
  ) => {
    e.preventDefault();
    if (!posForm.totalAmount) return;
    const sId = Number(posForm.shopId) || data.shops?.[0]?.id || data.warehouses?.[0]?.id || 1;
    const targetShop =
      (data.shops || []).find((s) => s.id === sId) ||
      (data.warehouses || []).find((w) => w.id === sId);
    const total = Number(posForm.totalAmount) || 0;
    const effectiveGstRate =
      posForm.gstRatePct !== "" ? Number(posForm.gstRatePct) || 0 : isSimpleMode ? 0 : 18;
    const tax = effectiveGstRate > 0 ? Math.round(total * (effectiveGstRate / (100 + effectiveGstRate))) : 0;
    const billNo = `POS-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const cleanBiz = posForm.customerBusinessName.trim();
    const custName = posForm.customerName.trim() || cleanBiz || "Walk-In Customer (Nakad)";
    const cleanAddr = posForm.customerAddress.trim();
    const cleanGstin = posForm.customerGstin.trim().toUpperCase();
    const soldItemId = Number(posForm.inventoryItemId || 0);
    const soldQty = Number(posForm.quantity || 0);

    const matchedInvItem =
      (!lineItems || lineItems.length === 0) && soldItemId > 0 && soldQty > 0
        ? dataRef.current.inventory.find((item) => item.id === soldItemId)
        : null;
    const effectiveLines =
      lineItems && lineItems.length > 0
        ? lineItems
        : matchedInvItem
          ? [
            {
              inventoryItemId: matchedInvItem.id,
              name: matchedInvItem.name,
              quantity: soldQty,
              unit: matchedInvItem.unit,
              unitPrice: matchedInvItem.unitCost,
            },
          ]
          : [];

    const deductMap = new Map<number, number>();
    for (const li of effectiveLines) {
      deductMap.set(li.inventoryItemId, (deductMap.get(li.inventoryItemId) || 0) + li.quantity);
    }

    const lowWarnings: string[] = [];
    for (const [id, qtyOut] of deductMap.entries()) {
      const inv = dataRef.current.inventory.find((item) => item.id === id);
      if (inv) {
        const nextInvQty = Math.max(0, inv.currentStock - qtyOut);
        if (nextInvQty <= inv.minThreshold) {
          lowWarnings.push(`${inv.name} (${nextInvQty} ${inv.unit} left)`);
        }
      }
    }

    const newSale = {
      id: Date.now(),
      shopId: sId,
      shopName: targetShop?.name || data.businessProfile?.companyName || "Main Shop",
      billNumber: billNo,
      customerName: custName,
      ...(cleanBiz ? { customerBusinessName: cleanBiz } : {}),
      customerPhone: posForm.customerPhone.trim() || "+91 98000 00000",
      ...(cleanAddr ? { customerAddress: cleanAddr } : {}),
      ...(cleanGstin ? { customerGstin: cleanGstin } : {}),
      gstRatePct: effectiveGstRate,
      itemsSummary: posForm.itemsSummary || "Counter retail sale",
      lineItems: effectiveLines.length > 0 ? effectiveLines : undefined,
      ...(posForm.paymentMode === "PARTIAL"
        ? (() => {
            const paidNow = Math.min(total, Math.max(0, Number(posForm.paidAmount) || 0));
            const effPaidDate = posForm.partialPaidDate || posForm.date || new Date().toISOString().split("T")[0];
            const initEntry = paidNow > 0 ? [{ id: Date.now() + 1, date: effPaidDate, amount: paidNow, mode: posForm.partialMode, note: "Paid on bill" }] : [];
            if (paidNow >= total) {
              return { paymentMode: posForm.partialMode, paidAmount: total, partialPaidDate: effPaidDate, paymentHistory: initEntry };
            }
            if (paidNow > 0) {
              return { paymentMode: "CREDIT" as const, paidAmount: paidNow, partialMode: posForm.partialMode, partialPaidDate: effPaidDate, paymentHistory: initEntry };
            }
            return { paymentMode: "CREDIT" as const, paidAmount: 0 };
          })()
        : posForm.paymentMode !== "CREDIT"
          ? (() => {
              const billDt = posForm.date || new Date().toISOString().split("T")[0];
              return {
                paymentMode: posForm.paymentMode,
                paidAmount: total,
                partialPaidDate: billDt,
                paymentHistory: total > 0 ? [{ id: Date.now() + 1, date: billDt, amount: total, mode: posForm.paymentMode, note: "Full payment on bill" }] : [],
              };
            })()
          : { paymentMode: posForm.paymentMode, paidAmount: 0 }),
      taxGst: tax,
      totalAmount: total,
      date: posForm.date || new Date().toISOString().split("T")[0],
    };

    updateStateAndPersist((prev) => {
      const nextInventory =
        deductMap.size > 0
          ? prev.inventory.map((item) => {
            const qtyOut = deductMap.get(item.id);
            if (!qtyOut) return item;
            const nextQty = Math.max(0, item.currentStock - qtyOut);
            return {
              ...item,
              currentStock: nextQty,
              status: computeStockStatus(nextQty, item.minThreshold),
            };
          })
          : prev.inventory;

      return {
        ...prev,
        shopSales: [newSale, ...(prev.shopSales || [])],
        inventory: nextInventory,
      };
    });

    setPosForm({
      shopId: "",
      customerName: "",
      customerBusinessName: "",
      customerPhone: "",
      customerAddress: "",
      customerGstin: "",
      gstRatePct: "",
      inventoryItemId: "",
      quantity: "",
      itemsSummary: "",
      paymentMode: "UPI",
      paidAmount: "",
      partialMode: "CASH",
      partialPaidDate: "",
      date: "",
      totalAmount: "",
    });
    setModalOpen("none");
    if (lowWarnings.length > 0) {
      showToast(`Bill saved & stock deducted! ⚠️ Low stock: ${lowWarnings.slice(0, 2).join(", ")}`);
    }
    const posPaidNow = "paidAmount" in newSale ? Number(newSale.paidAmount || 0) : 0;
    const posLeft = newSale.paymentMode === "CREDIT" ? Math.max(0, total - posPaidNow) : 0;
    triggerMotionConfirm(
      "saved",
      "POS BILL CONFIRMED",
      newSale.paymentMode === "CREDIT" && posPaidNow > 0
        ? `Bill ${newSale.billNumber}: Paid ₹${posPaidNow.toLocaleString("en-IN")} · Udhar ₹${posLeft.toLocaleString("en-IN")}`
        : `Bill ${newSale.billNumber} (₹${total.toLocaleString("en-IN")}) generated`
    );
  };

  // Customer Order Management Handlers
  const handleCreateCustomerOrder = (
    e: React.FormEvent,
    lineItems?: Array<{ inventoryItemId: number; name: string; quantity: number; unit: string; unitPrice: number }>
  ) => {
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

    const matchedInvItem =
      (!lineItems || lineItems.length === 0) && itemId > 0 && qty > 0
        ? dataRef.current.inventory.find((item) => item.id === itemId)
        : null;
    const effectiveLines =
      lineItems && lineItems.length > 0
        ? lineItems
        : matchedInvItem
          ? [
            {
              inventoryItemId: matchedInvItem.id,
              name: matchedInvItem.name,
              quantity: qty,
              unit: matchedInvItem.unit,
              unitPrice: matchedInvItem.unitCost,
            },
          ]
          : [];

    const deductMap = new Map<number, number>();
    if (orderForm.deductStock) {
      for (const li of effectiveLines) {
        deductMap.set(li.inventoryItemId, (deductMap.get(li.inventoryItemId) || 0) + li.quantity);
      }
    }

    const lowWarnings: string[] = [];
    for (const [id, qtyOut] of deductMap.entries()) {
      const inv = dataRef.current.inventory.find((item) => item.id === id);
      if (inv) {
        const nextInvQty = Math.max(0, inv.currentStock - qtyOut);
        if (nextInvQty <= inv.minThreshold) {
          lowWarnings.push(`${inv.name} (${nextInvQty} ${inv.unit} left)`);
        }
      }
    }

    const cleanOrderBiz = orderForm.customerBusinessName.trim();
    const cleanOrderGstin = orderForm.customerGstin.trim().toUpperCase();
    const newOrder = {
      id: Date.now(),
      orderNumber: orderNo,
      shopId: locId,
      shopName: targetLoc?.name || data.businessProfile?.companyName || "Main Store",
      customerName: orderForm.customerName.trim(),
      ...(cleanOrderBiz ? { customerBusinessName: cleanOrderBiz } : {}),
      customerPhone: orderForm.customerPhone.trim() || "+91 98000 00000",
      ...(cleanOrderGstin ? { customerGstin: cleanOrderGstin } : {}),
      deliveryAddress: orderForm.deliveryAddress.trim() || "Counter Pickup",
      itemsSummary: orderForm.itemsSummary.trim(),
      inventoryItemId: effectiveLines.length === 1 ? effectiveLines[0].inventoryItemId : itemId > 0 ? itemId : undefined,
      quantity: effectiveLines.length === 1 ? effectiveLines[0].quantity : qty > 0 ? qty : undefined,
      lineItems: effectiveLines.length > 0 ? effectiveLines : undefined,
      totalAmount: total,
      paymentStatus: orderForm.paymentStatus,
      orderStatus: "new_order" as const,
      orderDate: new Date().toISOString().split("T")[0],
      deliveryDate: orderForm.deliveryDate || new Date().toISOString().split("T")[0],
      channel: orderForm.channel,
    };

    updateStateAndPersist((prev) => {
      const nextInventory =
        deductMap.size > 0
          ? prev.inventory.map((item) => {
            const qtyOut = deductMap.get(item.id);
            if (!qtyOut) return item;
            const nextQty = Math.max(0, item.currentStock - qtyOut);
            return {
              ...item,
              currentStock: nextQty,
              status: computeStockStatus(nextQty, item.minThreshold),
            };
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
      customerBusinessName: "",
      customerPhone: "",
      customerGstin: "",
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
    if (lowWarnings.length > 0) {
      showToast(`Order ${orderNo} created! ⚠️ Low stock: ${lowWarnings.slice(0, 2).join(", ")}`);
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
    const targetOrder = (dataRef.current.customerOrders || []).find((o) => o.id === orderId);
    updateStateAndPersist((prev) => ({
      ...prev,
      customerOrders: (prev.customerOrders || []).map((o) =>
        o.id === orderId ? { ...o, paymentStatus: "paid" as const } : o
      ),
      sales: targetOrder?.convertedToInvoice
        ? prev.sales.map((s) =>
          s.invoiceNumber === targetOrder.convertedToInvoice
            ? { ...s, paymentStatus: "paid" as const }
            : s
        )
        : prev.sales,
    }));
    showToast("Order payment marked Paid!");
  };

  const handleConvertOrderToSale = (orderId: number) => {
    const order = (data.customerOrders || []).find((o) => o.id === orderId);
    if (!order || order.convertedToInvoice) return;
    const gstRate = isSimpleMode && !order.customerGstin ? 0 : 18;
    const tax = gstRate > 0 ? Math.round(order.totalAmount * (gstRate / (100 + gstRate))) : 0;
    const invNo = `INV-${order.orderNumber.replace("ORD-", "")}`;
    const newSale = {
      id: Date.now(),
      siteId: order.shopId,
      siteName: order.shopName,
      invoiceNumber: invNo,
      clientName: order.customerName,
      ...(order.customerBusinessName ? { clientBusinessName: order.customerBusinessName } : {}),
      ...(order.customerPhone ? { clientPhone: order.customerPhone } : {}),
      ...(order.deliveryAddress && order.deliveryAddress !== "Counter Pickup" ? { clientAddress: order.deliveryAddress } : {}),
      ...(order.customerGstin ? { clientGstin: order.customerGstin } : {}),
      ...(order.itemsSummary ? { itemsSummary: order.itemsSummary } : {}),
      gstRatePct: gstRate,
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
    const targetPo = dataRef.current.purchases.find((p) => p.id === poId);
    const shouldRestock = Boolean(
      nextDeliveryStatus === "delivered" &&
      targetPo?.restockItemId &&
      (targetPo?.restockQuantity || 0) > 0 &&
      !targetPo?.restocked
    );
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) =>
        p.id === poId
          ? {
            ...p,
            deliveryStatus: nextDeliveryStatus,
            restocked: shouldRestock ? true : p.restocked,
          }
          : p
      ),
      inventory:
        shouldRestock && targetPo?.restockItemId && targetPo?.restockQuantity
          ? prev.inventory.map((item) => {
            if (item.id !== targetPo.restockItemId) return item;
            const nextQty = item.currentStock + (targetPo.restockQuantity || 0);
            return {
              ...item,
              currentStock: nextQty,
              status: computeStockStatus(nextQty, item.minThreshold),
            };
          })
          : prev.inventory,
    }));
    if (shouldRestock && targetPo?.restockQuantity) {
      showToast(`PO ${targetPo.poNumber} delivered & +${targetPo.restockQuantity} added to stock!`);
    } else {
      showToast(`Purchase Order marked ${nextDeliveryStatus.replace("_", " ")}.`);
    }
  };

  const handleReceiveCustomerPayment = (payload: {
    customerName: string;
    amount: number;
    paymentMode: "UPI" | "CASH" | "BANK";
    paymentDate?: string;
  }) => {
    const cleanTarget = payload.customerName.trim().toLowerCase();
    const receivedAmt = Math.max(0, payload.amount);
    const payDate = payload.paymentDate || new Date().toISOString().split("T")[0];
    if (!cleanTarget || receivedAmt <= 0) return;

    updateStateAndPersist((prev) => {
      let remaining = receivedAmt;
      const settledInvoiceNums = new Set<string>();

      const nextSales = prev.sales.map((s) => {
        if (remaining <= 0) return s;
        if (s.clientName.trim().toLowerCase() !== cleanTarget || s.paymentStatus === "paid") return s;
        const due = getSaleCollectibleDue(s);
        if (due <= 0) return s;
        const take = Math.min(remaining, due);
        remaining -= take;
        const updated = appendBillPaymentToSale(s, {
          amount: take,
          mode: payload.paymentMode,
          date: payDate,
          note: "Customer payment collected",
        });
        if (updated.paymentStatus === "paid") settledInvoiceNums.add(updated.invoiceNumber);
        return updated;
      });

      const posPaidMode = payload.paymentMode === "CASH" ? ("CASH" as const) : ("UPI" as const);
      const nextShopSales = (prev.shopSales || []).map((b) => {
        if (remaining <= 0) return b;
        if (b.customerName.trim().toLowerCase() !== cleanTarget || b.paymentMode !== "CREDIT") return b;
        const due = getShopSaleCreditDue(b);
        if (due <= 0) return { ...b, paymentMode: posPaidMode, paidAmount: b.totalAmount };
        const take = Math.min(remaining, due);
        remaining -= take;
        return appendBillPaymentToShopSale(b, {
          amount: take,
          mode: payload.paymentMode,
          date: payDate,
          note: "Customer payment collected",
        });
      });

      const nextOrders = (prev.customerOrders || []).map((o) => {
        if (o.convertedToInvoice && settledInvoiceNums.has(o.convertedToInvoice)) {
          return { ...o, paymentStatus: "paid" as const };
        }
        if (
          remaining > 0 &&
          !o.convertedToInvoice &&
          o.customerName.trim().toLowerCase() === cleanTarget &&
          o.paymentStatus !== "paid" &&
          remaining >= o.totalAmount
        ) {
          remaining -= o.totalAmount;
          return { ...o, paymentStatus: "paid" as const };
        }
        return o;
      });

      return {
        ...prev,
        sales: nextSales,
        shopSales: nextShopSales,
        customerOrders: nextOrders,
      };
    });

    setSelectedCustomerForPay(null);
    setModalOpen("none");
    showToast(`Received ₹${receivedAmt.toLocaleString("en-IN")} from ${payload.customerName} (${payload.paymentMode})!`);
    triggerMotionConfirm(
      "saved",
      "PAYMENT RECEIVED",
      `₹${receivedAmt.toLocaleString("en-IN")} received from ${payload.customerName} via ${payload.paymentMode}`
    );
  };

  // Filtered Inventory (by Site, Shop/Branch & Warehouse/Godown)
  const filteredInventory = data.inventory.filter((i) => {
    if (data.businessProfile?.accountType === "product_based") {
      if (selectedShopFilter !== "all") {
        const targetShop =
          (data.shops || []).find((s) => s.id === selectedShopFilter) ||
          (data.warehouses || []).find((w) => w.id === selectedShopFilter);
        const matchesShop =
          i.siteId === selectedShopFilter ||
          (targetShop ? i.siteName === targetShop.name || i.warehouseName === targetShop.name : false);
        if (!matchesShop) return false;
      }
    } else if (selectedSiteFilter !== "all" && i.siteId !== selectedSiteFilter) {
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

  // Location Scoping for BOTH Product Branches & Service Sites when Header Filter is picked
  const activeProductBranch =
    data.businessProfile?.accountType === "product_based" && selectedShopFilter !== "all"
      ? (data.shops || []).find((s) => s.id === selectedShopFilter) ||
      (data.warehouses || []).find((w) => w.id === selectedShopFilter) ||
      null
      : null;

  const activeServiceSite =
    data.businessProfile?.accountType !== "product_based" && selectedSiteFilter !== "all"
      ? data.sites.find((s) => s.id === selectedSiteFilter) || null
      : null;

  const activeLocationLabel = activeProductBranch?.name || activeServiceSite?.name || null;
  const clearActiveLocationFilter = () => {
    if (data.businessProfile?.accountType === "product_based") setSelectedShopFilter("all");
    else setSelectedSiteFilter("all");
  };

  const branchScopedData = filterBranchScopedState(
    data,
    filteredInventory,
    activeProductBranch,
    activeServiceSite
  );

  // Metrics
  const {
    pendingApprovalsCount,
    totalSalesInr,
    totalSalesBaseInr,
    totalSalesGstInr,
    totalPurchasesInr,
    totalExpensesInr,
    estimatedInputTaxGstInr,
    netGstPayableInr,
    grossProfitInr,
    totalInventoryValuationInr,
    totalDebtorsReceivablesInr,
    totalCreditorsPayablesInr,
    totalTdsDeductedInr,
  } = computeBranchMetrics(branchScopedData, data);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 antialiased">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold tracking-wide uppercase">Loading Dammerz Business Management Application...</p>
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
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">DAMMERZ</h1><p className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">Business Management Application</p>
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

              {googleSignupToken ? (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center justify-between gap-2">
                  <span className="truncate">✓ Google Verified: {regForm.email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setGoogleSignupToken("");
                      setRegForm((prev) => ({ ...prev, email: "" }));
                    }}
                    className="text-[10px] underline shrink-0"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <a
                  href="/api/auth/google?mode=register"
                  className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition shadow-2xs flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                  </svg>
                  <span>Sign Up with Google</span>
                </a>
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
                  disabled={Boolean(googleSignupToken)}
                  placeholder="rajesh@sharmatraders.in"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {googleSignupToken ? "Password (Optional)" : "Password *"}
                  </label>
                  <input
                    required={!googleSignupToken}
                    type="password"
                    minLength={googleSignupToken ? undefined : 6}
                    placeholder={googleSignupToken ? "Optional backup password" : "Min 6 characters"}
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
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={regForm.city}
                    onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    placeholder="07AABCM1234F1Z9"
                    value={regForm.gstin}
                    onChange={(e) => setRegForm({ ...regForm, gstin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Business Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, accountType: "product_based" })}
                    className={`p-2 rounded-xl border text-left transition ${regForm.accountType === "product_based" ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-700"}`}
                  >
                    <div className="font-bold">🏪 Product / Shop</div>
                    <div className="text-[10px] opacity-75">Orders, POS &amp; Stock</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, accountType: "service_based" })}
                    className={`p-2 rounded-xl border text-left transition ${regForm.accountType === "service_based" ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-700"}`}
                  >
                    <div className="font-bold">🏗️ Contractor / Service</div>
                    <div className="text-[10px] opacity-75">Sites, Attendance &amp; Tenders</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">App Simplicity</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, businessSize: "small_local" })}
                    className={`p-2 rounded-xl border text-left transition ${regForm.businessSize === "small_local" ? "bg-emerald-700 text-white border-emerald-700" : "border-slate-200 text-slate-700"}`}
                  >
                    <div className="font-bold">Small SME (Easy Mode)</div>
                    <div className="text-[10px] opacity-80">Clean B2B UI + Orders &amp; Stock</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, businessSize: "mid_enterprise" })}
                    className={`p-2 rounded-xl border text-left transition ${regForm.businessSize === "mid_enterprise" ? "bg-blue-700 text-white border-blue-700" : "border-slate-200 text-slate-700"}`}
                  >
                    <div className="font-bold">Mid / Enterprise</div>
                    <div className="text-[10px] opacity-80">Full Suite + AI Agents</div>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={regLoading}
                className="w-full py-3 rounded-xl bg-[#075E54] text-white font-bold text-sm hover:bg-[#064e46] transition shadow-sm disabled:opacity-50"
              >
                {regLoading ? "Creating Workspace..." : "Create Profile & Open Dashboard"}
              </button>

              <div className="text-center pt-1">
                <Link href="/checkout" className="text-[11px] font-semibold text-blue-600 hover:underline">
                  Need a paid AI plan? Subscribe via PayU Gateway →
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              {(loginError || authErrorParam) && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span>
                      {loginError ||
                        (authErrorParam === "google_not_configured"
                          ? "Google OAuth keys are missing in .env / Vercel. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
                          : authErrorParam === "google_unregistered"
                            ? `Google email (${authEmailParam || ""}) is not registered yet. Switch to Register Business to create your workspace.`
                            : authErrorParam === "account_disabled"
                              ? "This login has been disabled by the Owner."
                              : "Google sign-in failed. Verify your Google OAuth Authorized Redirect URI.")}
                    </span>
                    {authErrorParam === "google_not_configured" && typeof window !== "undefined" && (
                      <p className="text-[10px] font-mono text-red-600 break-all">
                        Callback URI: {window.location.origin}/api/auth/google/callback
                      </p>
                    )}
                  </div>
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

          {workspaceId === "default" &&
            !availableUsers.some((u) => u.password === "__HASHED__" || u.password.startsWith("scrypt$")) && (
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Demo Workspace Accounts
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
                          setLoginPassword("");
                          setLoginError("Enter the password for this account above to sign in.");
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
            )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-[#FBFBFC] text-slate-900 flex flex-col antialiased">
      {/* Payment Success Banner if routed from PayU */}
      {paymentSuccess && !bannerDismissed && (
        <div className="shrink-0 bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2 max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
              <span>
                <b>PayU Payment Confirmed!</b> Your subscription (
                {SUBSCRIPTION_PLANS.find((p) => p.tierKey === tierParam)?.name || tierParam || "Selected Plan"}) is now ACTIVE
                {txnIdParam ? ` (Txn: ${txnIdParam})` : ""}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-1 rounded hover:bg-emerald-700/70 text-emerald-100 shrink-0"
              aria-label="Dismiss payment confirmation"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Pending Payment Guard Banner when owner signed in before completing PayU */}
      {workspaceId !== "default" && data.businessProfile?.paymentStatus === "pending" && (
        <div className="shrink-0 bg-amber-50 border-b border-amber-200 text-amber-950 px-4 py-2 text-xs font-medium">
          <div className="max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <b>Subscription Payment Pending:</b> Complete your PayU payment to activate your workspace billing &amp; receipts.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPayuBillingOpen(true)}
                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/70 text-amber-900 font-semibold text-[11px]"
              >
                Already Paid? Verify Status
              </button>
              <Link
                href={`/checkout?tier=${encodeURIComponent(data.businessProfile?.subscriptionTier || "tier2_6999")}&workspace=${encodeURIComponent(workspaceId)}`}
                className="px-3 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-bold text-[11px]"
              >
                Complete PayU Payment →
              </Link>
            </div>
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
      <header className="sticky top-0 md:static shrink-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/90 pt-[env(safe-area-inset-top)]">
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
                  DAMMERZ<span className="hidden sm:inline text-xs font-bold text-slate-500 ml-1.5">Business Management Application</span>
                </span>
                <span className="sm:hidden text-[10px] font-semibold text-slate-500 block leading-none truncate max-w-[140px] capitalize">
                  {activeView === "overview" ? (data.businessProfile?.companyName || (data.businessProfile?.accountType === "product_based" ? "Retail & Stock" : "Service & Sites")) : activeView.replace(/_/g, " ")}
                </span>
              </div>
            </Link>
            {!isSimpleMode ? (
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
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 whitespace-nowrap shrink-0">
                <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Easy Business Mode</span>
              </span>
            )}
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
                  {data.businessProfile?.accountType === "product_based" ? "Branch:" : "Site:"}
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
                      <option value="all">All Branches ({productBranches.length})</option>
                      {productBranches.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({getBranchMeta(s.branchType).shortLabel})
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

            {/* Pending Approvals Alert Pill (compact on mobile header, full on tablet/desktop) */}
            <button
              type="button"
              onClick={() => setActiveView("approvals")}
              className="sm:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200 active:scale-95 transition"
              aria-label="Open Pending Approvals"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span className={`min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[10px] font-extrabold ${pendingApprovalsCount > 0 ? "bg-amber-600 text-white" : "bg-amber-200/80 text-amber-900"}`}>
                {pendingApprovalsCount}
              </span>
            </button>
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
                title="How to use Dammerz Business Management Application"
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
                <option value="all">All Branches ({productBranches.length})</option>
                {productBranches.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({getBranchMeta(s.branchType).shortLabel})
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
                    {userRole.replace("_", " ")} • {data.businessProfile?.companyName || "Dammerz Business Management Application"}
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

            {/* Quick 1-Tap Mobile Actions */}
            <div className="grid grid-cols-4 gap-2 text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(data.businessProfile?.accountType === "product_based" ? "pos_bill" : "sale");
                  setMobileMenuOpen(false);
                }}
                className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex flex-col items-center gap-1 active:scale-95 transition"
              >
                <Receipt className="w-4 h-4 text-emerald-600" />
                <span className="truncate w-full text-center">+ {data.businessProfile?.accountType === "product_based" ? "Bill" : "Sale"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView("staff");
                  setMobileMenuOpen(false);
                }}
                className="p-2.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 flex flex-col items-center gap-1 active:scale-95 transition"
              >
                <Users className="w-4 h-4 text-blue-600" />
                <span className="truncate w-full text-center">{isSimpleMode ? "Hajri" : "Attendance"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalOpen("inventory");
                  setMobileMenuOpen(false);
                }}
                className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-800 flex flex-col items-center gap-1 active:scale-95 transition"
              >
                <Package className="w-4 h-4 text-indigo-600" />
                <span className="truncate w-full text-center">+ Stock</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView("approvals");
                  setMobileMenuOpen(false);
                }}
                className="relative p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col items-center gap-1 active:scale-95 transition"
              >
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span className="truncate w-full text-center">Approvals</span>
                {pendingApprovalsCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-600 text-white text-[9px] flex items-center justify-center">
                    {pendingApprovalsCount}
                  </span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              {(
                [
                  ["overview", isSimpleMode ? "Business Home (Vyapar)" : "Home Overview", <LayoutDashboard key="ov" className="w-4 h-4 shrink-0" />],
                  data.businessProfile?.accountType === "product_based"
                    ? ["shops", branchSectionLabel, <Store key="sh" className="w-4 h-4 shrink-0" />]
                    : ["sites", "Projects & Sites", <HardHat key="st" className="w-4 h-4 shrink-0" />],
                  [
                    "inventory",
                    data.businessProfile?.accountType === "product_based"
                      ? isSimpleMode
                        ? "Products & Stock (Maal)"
                        : "Products & Stock Catalog"
                      : isSimpleMode
                        ? "Easy Stock Register"
                        : "Warehouse & Stock",
                    <Warehouse key="in" className="w-4 h-4 shrink-0" />,
                  ],
                  ["sales", isSimpleMode ? "Sales, Orders & Credit (Bikri)" : data.businessProfile?.accountType === "product_based" ? "Sales & Orders" : "Sales & Invoices", <Receipt key="sl" className="w-4 h-4 shrink-0" />],
                  ["purchases", isSimpleMode ? "Purchases (Maal Kharid)" : "Purchases & POs", <ShoppingCart key="pr" className="w-4 h-4 shrink-0" />],
                  ["staff", isSimpleMode ? "Staff & Attendance (Hajri)" : "Staff & Attendance", <Users key="sf" className="w-4 h-4 shrink-0" />],
                  ["reports", isSimpleMode ? "Daily Account (Aaj Ka Hisab)" : "P&L Reports", <BarChart3 key="rp" className="w-4 h-4 shrink-0" />],
                  ["vendors", isSimpleMode ? "Suppliers" : "Suppliers & Vendors", <Truck key="vn" className="w-4 h-4 shrink-0" />],
                  ...(data.businessProfile?.accountType !== "product_based"
                    ? [
                      ["dpr", "Daily Progress (DPR)", <ClipboardList key="dp" className="w-4 h-4 shrink-0" />],
                      ["tenders", "Tenders & EMD", <FileText key="tn" className="w-4 h-4 shrink-0" />],
                    ]
                    : []),
                  ["approvals", `Approvals (${pendingApprovalsCount})`, <ShieldAlert key="ap" className="w-4 h-4 shrink-0" />],
                  ["ai_chat", "AI Assistant Chat", <Bot key="ai" className="w-4 h-4 shrink-0" />],
                  ["whatsapp", "WhatsApp Control", <Smartphone key="wa" className="w-4 h-4 shrink-0" />],
                  ...(!isSimpleMode ? [["ai_agents", "Autonomous Agents", <Sparkles key="ag" className="w-4 h-4 shrink-0" />]] : []),
                  ...(userRole === "owner" ? [["team_logins", "Team Logins", <UserPlus key="tl" className="w-4 h-4 shrink-0" />]] : []),
                ] as Array<[typeof activeView, string, React.ReactNode]>
              ).map(([viewKey, label, iconEl]) => (
                <button
                  key={viewKey}
                  type="button"
                  onClick={() => {
                    setActiveView(viewKey);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-3 rounded-2xl border text-left transition flex items-center justify-between gap-2 active:scale-[0.98] min-h-[46px] ${activeView === viewKey
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-slate-50/80 text-slate-800 border-slate-200/90 hover:bg-slate-100"
                    }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={activeView === viewKey ? "text-white" : "text-slate-600"}>{iconEl}</span>
                    <span className="truncate">{label}</span>
                  </div>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${activeView === viewKey ? "text-slate-300" : "text-slate-400"}`} />
                </button>
              ))}
            </div>

            {userRole === "owner" && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleLoadSampleTemplate();
                    setMobileMenuOpen(false);
                  }}
                  className="py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+ Demo Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleClearAllData();
                  }}
                  className="py-2.5 px-3 rounded-xl border border-red-200 bg-red-50/80 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Data</span>
                </button>
              </div>
            )}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setModalOpen("help_guide");
                  setMobileMenuOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>Guide</span>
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
      <div className="flex-1 min-h-0 flex md:overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-60 bg-white border-r border-slate-200 shrink-0 hidden md:flex flex-col justify-between py-4 md:h-full md:overflow-y-auto overscroll-contain">
          <div className="space-y-6 px-3">
            {/* Primary Section — Adapted to Business Account Type */}
            {data.businessProfile?.accountType === "product_based" ? (
              <>
                <div>
                  <p className={`px-3 text-[11px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${isMfgFocused ? "text-indigo-700" : "text-emerald-700"}`}>
                    {isMfgFocused ? (
                      <Factory className="w-3.5 h-3.5 text-indigo-600" />
                    ) : (
                      <Store className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>{isMfgFocused ? "Factory, Units & Stock" : hasMfgBranch ? "Branches, Units & Stock" : "Retail, Shops & Stock"}</span>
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
                      <span>{isSimpleMode ? "Business Home (Vyapar)" : "Overview Dashboard"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("shops")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "shops"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      {isMfgFocused ? (
                        <Factory className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Store className="w-4 h-4 text-emerald-600" />
                      )}
                      <span>{branchSectionLabel}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("inventory")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "inventory"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Warehouse className="w-4 h-4 text-amber-500" />
                      <span>
                        {data.businessProfile?.accountType === "product_based"
                          ? isSimpleMode
                            ? "Products & Stock (Maal)"
                            : "Products & Stock Catalog"
                          : isSimpleMode
                            ? "Easy Stock Register"
                            : "Warehouse & Stock Ledger"}
                      </span>
                    </button>
                    <button
                      onClick={() => setActiveView("staff")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "staff"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>{isSimpleMode ? "Staff & Attendance (Hajri)" : "Store Staff & Payroll"}</span>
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
                      <span>{isSimpleMode ? "Sales, Orders & Credit (Bikri)" : "Sales, Orders & Invoices"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("purchases")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "purchases"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{isSimpleMode ? "Purchases (Maal Kharid)" : "Purchases & Restock POs"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("vendors")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "vendors"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>{isSimpleMode ? "Suppliers (Vyapari)" : "Suppliers & Distributors"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("reports")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "reports"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>{isSimpleMode ? "Daily Account & Profit (Hisab / Munafa)" : "Reports & P&L Statement"}</span>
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
                      <span>{isSimpleMode ? "Business Home (Vyapar)" : "Home Dashboard"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("sites")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "sites"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <HardHat className="w-4 h-4" />
                      <span>Projects &amp; Client Sites</span>
                    </button>
                    <button
                      onClick={() => setActiveView("staff")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "staff"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>{isSimpleMode ? "Staff & Attendance (Hajri)" : "Team & Attendance"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("dpr")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "dpr"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>Daily Site Updates (DPR)</span>
                    </button>
                    <button
                      onClick={() => setActiveView("inventory")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "inventory"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Warehouse className="w-4 h-4 text-amber-500" />
                      <span>{isSimpleMode ? "Easy Stock Register" : "Materials & Storehouses"}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <p className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Money, Bills &amp; Suppliers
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
                      <span>{isSimpleMode ? "Billing & Credit (Bikri)" : "Client Bills & Payments"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("purchases")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "purchases"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{isSimpleMode ? "Purchases (Maal Kharid)" : "Purchases & Vendor Bills"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("tenders")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "tenders"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>Tenders &amp; Bids</span>
                    </button>
                    <button
                      onClick={() => setActiveView("vendors")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "vendors"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>{isSimpleMode ? "Suppliers (Vyapari)" : "Suppliers & Contractors"}</span>
                    </button>
                    <button
                      onClick={() => setActiveView("reports")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "reports"
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>{isSimpleMode ? "Daily Account (Aaj Ka Hisab)" : "Profit, Tax & Reports"}</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* AI Core & Automation */}
            <div>
              <p className="px-3 text-[11px] font-bold text-indigo-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{isSimpleMode ? "Help & Controls" : "AI Automation"}</span>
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
                    <span>{isSimpleMode ? "Check & Approve (Ok)" : "Owner Approval Queue"}</span>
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
                  <span>{isSimpleMode ? "Smart Assistant (AI Madad)" : "Site Staff AI Chatbot"}</span>
                </button>
                <button
                  onClick={() => setActiveView("whatsapp")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${activeView === "whatsapp"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                >
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>{isSimpleMode ? "WhatsApp Connect" : "WhatsApp Console"}</span>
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
                    <span>{isSimpleMode ? "Staff Passwords (Logins)" : "Employee Onboarding & Logins"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick PayU Plan Badge & Demo Tools */}
          <div className="px-4 pt-4 mt-4 border-t border-slate-100 space-y-2.5">
            {(() => {
              const activeTier =
                SUBSCRIPTION_PLANS.find((p) => p.tierKey === data.businessProfile?.subscriptionTier) ||
                SUBSCRIPTION_PLANS[1];
              return (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span className="truncate">{activeTier.name}</span>
                    <span
                      className={`font-semibold capitalize shrink-0 ${data.businessProfile?.paymentStatus === "pending" ? "text-amber-700" : "text-emerald-700"
                        }`}
                    >
                      {data.businessProfile?.paymentStatus === "pending"
                        ? "Pending"
                        : data.businessProfile?.paymentStatus === "trial"
                          ? "Trial"
                          : "Active"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    ₹{activeTier.priceInr.toLocaleString("en-IN")}/mo •{" "}
                    {data.businessProfile?.paymentStatus === "pending" ? "Awaiting PayU payment" : "Application Unlocked"}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <Link
                      href={`/checkout?tier=${activeTier.tierKey}${workspaceId && workspaceId !== "default" ? `&workspace=${encodeURIComponent(workspaceId)}` : ""}`}
                      className="text-[11px] text-blue-600 hover:underline font-medium"
                    >
                      Manage PayU Billing →
                    </Link>
                    {workspaceId !== "default" && (
                      <button
                        type="button"
                        onClick={() => setPayuBillingOpen(true)}
                        className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
                      >
                        Receipts
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
            {userRole === "owner" && (
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={handleLoadSampleTemplate}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition truncate"
                >
                  + Demo Data
                </button>
                <button
                  type="button"
                  onClick={handleClearAllData}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition truncate"
                >
                  Clear Data
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Dynamic Content Panel */}
        <main
          ref={mainScrollRef}
          className={`flex-1 min-w-0 md:h-full md:overflow-y-auto overscroll-contain px-3.5 py-4 sm:p-6 lg:p-8 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-8 ${isSimpleMode ? "bg-slate-50/70" : ""}`}
        >
          <div key={activeView} className="animate-crm-fade-up">
            {/* 1. OVERVIEW DASHBOARD */}
            {activeView === "overview" &&
              (isSimpleMode ? (
                <SmallBusinessOverview
                  data={branchScopedData}
                  userRole={userRole}
                  isMfgFocused={isMfgFocused}
                  totalSalesInr={totalSalesInr}
                  totalPurchasesInr={totalPurchasesInr}
                  totalInventoryValuationInr={totalInventoryValuationInr}
                  totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                  totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                  totalExpensesInr={totalExpensesInr}
                  pendingApprovalsCount={pendingApprovalsCount}
                  setActiveView={setActiveView}
                  setSalesTab={setSalesTab}
                  setModalOpen={setModalOpen}
                  setSelectedInvoiceForBill={setSelectedInvoiceForBill}
                  setSelectedShopBillForPrint={setSelectedShopBillForPrint}
                  handleMarkSalePaid={handleMarkSalePaid}
                  handleMarkShopSalePaid={handleMarkShopSalePaid}
                  onOpenEditBill={(bill) => setSelectedBillForEdit(bill)}
                  handleLoadSampleTemplate={handleLoadSampleTemplate}
                  handleClearAllData={handleClearAllData}
                  hasDemoData={hasDemoData}
                  handleApprovalAction={handleApprovalAction}
                  handleQuickCashOrUdhar={handleQuickCashOrUdhar}
                  onOpenCreateShop={handleOpenCreateShop}
                  activeBranchLabel={activeLocationLabel}
                  onClearBranchFilter={clearActiveLocationFilter}
                  onOpenReceiveCustomerPayment={() => {
                    setSelectedCustomerForPay(null);
                    setModalOpen("customer_payment");
                  }}
                  showToast={showToast}
                />
              ) : data.businessProfile?.accountType !== "product_based" ? (
                <ServiceMidOverview
                  data={branchScopedData}
                  allSites={data.sites}
                  allStaff={data.staff}
                  userRole={userRole}
                  todayIsoDate={todayIsoDate}
                  currentDayOfMonth={currentDayOfMonth}
                  activeLocationLabel={activeLocationLabel}
                  selectedSiteFilter={selectedSiteFilter}
                  onClearLocationFilter={clearActiveLocationFilter}
                  onSelectSiteFilter={(siteId) => setSelectedSiteFilter(siteId)}
                  totalSalesInr={totalSalesInr}
                  totalPurchasesInr={totalPurchasesInr}
                  totalExpensesInr={totalExpensesInr}
                  totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                  totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                  grossProfitInr={grossProfitInr}
                  netGstPayableInr={netGstPayableInr}
                  pendingApprovalsCount={pendingApprovalsCount}
                  getStaffDayStatus={getStaffDayStatus}
                  getSiteFinancials={getSiteFinancials}
                  setActiveView={setActiveView}
                  setSalesTab={setSalesTab}
                  setInventoryTab={setInventoryTab}
                  setModalOpen={setModalOpen}
                  onOpenDprModal={handleOpenDprModal}
                  onOpenSaleForSite={(site) => {
                    setSaleForm((prev) => ({
                      ...prev,
                      siteId: String(site.id),
                      clientName: site.clientName || "",
                    }));
                    setModalOpen("sale");
                  }}
                  onOpenReceivePaymentForClient={(clientName, dueAmount) => {
                    setSelectedCustomerForPay({ name: clientName, dueAmount });
                    setModalOpen("customer_payment");
                  }}
                  onViewInvoiceSlip={(sale) => setSelectedInvoiceForBill(sale)}
                  handleLoadSampleTemplate={handleLoadSampleTemplate}
                  handleClearAllData={handleClearAllData}
                  hasDemoData={hasDemoData}
                  handleApprovalAction={handleApprovalAction}
                  openEditApprovalModal={openEditApprovalModal}
                  whatsappLogs={whatsappLogs}
                  agenticGoal={agenticGoal}
                  setAgenticGoal={setAgenticGoal}
                  isAgenticLoading={isAgenticLoading}
                  handleRunAgenticCopilot={handleRunAgenticCopilot}
                  agenticPlan={agenticPlan}
                  handleStageAgenticAction={handleStageAgenticAction}
                  showToast={showToast}
                />
              ) : (
                <div className="space-y-6 max-w-7xl mx-auto">
                  {/* Empty Workspace Quick Demo Data Loader */}
                  {userRole === "owner" &&
                    data.inventory.length === 0 &&
                    data.sales.length === 0 &&
                    (data.customerOrders || []).length === 0 &&
                    data.sites.length === 0 &&
                    (data.shops || []).length === 0 && (
                      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-950">
                              Analyze Dammerz with Realistic Demo Data
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Your workspace is currently clean. Load sample{" "}
                              {data.businessProfile?.accountType === "product_based"
                                ? "shops, warehouses, stock items, customer orders, POS bills, and approvals"
                                : "project sites, warehouses, tenders, DPRs, staff attendance, and invoices"}{" "}
                              in 1 click (you can clear it anytime).
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleLoadSampleTemplate}
                          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition active:scale-95"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Load Demo Data</span>
                        </button>
                      </div>
                    )}
                  {/* Mobile Clear Demo Data Banner (shown after loading sample data) */}
                  {userRole === "owner" && hasDemoData && (
                    <div className="md:hidden rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-amber-950">Sample Demo Data Active</p>
                        <p className="text-[11px] text-amber-800/90 mt-0.5">
                          Clear sample records anytime to start with a clean workspace.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearAllData}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 active:scale-95 transition shadow-2xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Demo Data</span>
                      </button>
                    </div>
                  )}
                  {activeLocationLabel && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-indigo-950">
                        Scoped to {data.businessProfile?.accountType === "product_based" ? "Branch" : "Project Site"}: <b>{activeLocationLabel}</b>
                      </span>
                      <button
                        type="button"
                        onClick={clearActiveLocationFilter}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 font-bold hover:bg-indigo-100 transition"
                      >
                        Show All Locations
                      </button>
                    </div>
                  )}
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
                        <>
                          {totalDebtorsReceivablesInr > 0 && (
                            <button
                              onClick={() => setModalOpen("customer_payment")}
                              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold shadow-xs hover:bg-amber-100 active:scale-95 transition whitespace-nowrap"
                            >
                              <Wallet className="w-3.5 h-3.5 text-amber-700" />
                              <span>Receive Payment</span>
                            </button>
                          )}
                          <button
                            onClick={() => setModalOpen("purchase")}
                            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold shadow-sm hover:bg-blue-700 active:scale-95 transition whitespace-nowrap"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>Create PO</span>
                          </button>
                          <button
                            onClick={() => setModalOpen("site")}
                            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-95 transition whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Create Site</span>
                          </button>
                        </>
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
                            ? "Sales & Orders (Bikri)"
                            : data.businessProfile?.accountType === "product_based"
                              ? "Sales, Orders & POS"
                              : "Project Billing (Sales)"}
                        </span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                          <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                        </div>
                      </div>
                      <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 mt-2 sm:mt-2.5 truncate">
                        ₹{(data.businessProfile?.accountType === "product_based" ? totalSalesInr + (branchScopedData.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0) : totalSalesInr).toLocaleString("en-IN")}
                      </p>
                      <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-emerald-700 font-semibold mt-2 pt-2 border-t border-slate-100 gap-1">
                        <span className="truncate">
                          {isSimpleMode
                            ? `${(branchScopedData.customerOrders || []).length} Orders • ${branchScopedData.sales.length + (branchScopedData.shopSales || []).length} Bills`
                            : data.businessProfile?.accountType === "product_based"
                              ? `${(branchScopedData.customerOrders || []).length} Orders • ${branchScopedData.sales.length} Inv • ${(branchScopedData.shopSales || []).length} POS`
                              : `${branchScopedData.sales.length} Client GST Invoices`}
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
                            ? "Stock Value (Maal)"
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
                            ? `${branchScopedData.inventory.length} Items • ${branchScopedData.inventory.filter((i) => i.currentStock <= i.minThreshold).length} Low`
                            : data.businessProfile?.accountType === "product_based"
                              ? `${branchScopedData.inventory.length} SKUs in Warehouses`
                              : `${branchScopedData.purchases.length} POs • Payable ₹${totalCreditorsPayablesInr.toLocaleString("en-IN")}`}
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
                            ? "To Collect (Lena Hai / Udhar)"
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
                            ? `To Pay (Dena Hai): ₹${totalCreditorsPayablesInr.toLocaleString("en-IN")}`
                            : data.businessProfile?.accountType === "product_based"
                              ? `${branchScopedData.purchases.length} Supplier POs`
                              : `Receivable: ₹${totalDebtorsReceivablesInr.toLocaleString("en-IN")}`}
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

                  {/* Mid-Size Service Daily Operations Control Tower (Morning -> Execution -> Billing -> Compliance) */}
                  {!isSimpleMode && data.businessProfile?.accountType !== "product_based" && (() => {
                    const activeSitesList = data.sites.filter((s) => s.status === "in_progress");
                    const sitesMissingDpr = activeSitesList.filter(
                      (s) =>
                        !data.dailyReports.some(
                          (r) => (r.siteId === s.id || r.siteName === s.name) && r.date === todayIsoDate
                        )
                    );
                    const unmarkedStaffCount = branchScopedData.staff.filter(
                      (st) => !st.attendanceLog?.[todayIsoDate]
                    ).length;
                    const inTransitMtnCount = (data.stockTransfers || []).filter(
                      (t) => t.status === "in_transit"
                    ).length;
                    const openPoCount = branchScopedData.purchases.filter(
                      (p) => p.deliveryStatus !== "delivered"
                    ).length;
                    const unreleasedRetentionInr = branchScopedData.sales
                      .filter((s) => (s.retentionHeld || 0) > 0 && !s.retentionReleased)
                      .reduce((acc, s) => acc + (s.retentionHeld || 0), 0);
                    const unbilledExtrasCount = (data.siteVariations || []).filter(
                      (v) => v.kind === "extra_work" && v.amount > 0 && v.status !== "billed"
                    ).length;
                    const pendingTdsChallanInr = (data.tdsRecords || [])
                      .filter((t) => t.status === "deducted")
                      .reduce((acc, t) => acc + t.tdsAmount, 0);
                    const activeTendersCount = data.tenders.filter(
                      (t) => t.status !== "rejected" && t.status !== "awarded"
                    ).length;

                    return (
                      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                              <Clock className="w-4 h-4 text-indigo-600" />
                              <span>Daily Service Operations Workflow</span>
                            </h2>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              4-step execution loop across Site Mobilization, Procurement 3-Way Match, RA Billing, and Compliance
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            {todayIsoDate}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                                1. Morning Roll Call &amp; DPR
                              </span>
                              <p className="font-extrabold text-slate-950 text-sm mt-1">
                                {sitesMissingDpr.length} Sites Need DPR
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {unmarkedStaffCount} staff pending attendance check
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[11px]">
                              <button
                                type="button"
                                onClick={() => handleOpenDprModal(sitesMissingDpr[0]?.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition"
                              >
                                Log DPR
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveView("staff")}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                              >
                                Attendance
                              </button>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                                2. Material &amp; 3-Way QC
                              </span>
                              <p className="font-extrabold text-slate-950 text-sm mt-1">
                                {openPoCount} Open POs • {inTransitMtnCount} In Transit
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Log inward GRNs &amp; issue slips (MIS)
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setInventoryTab("grn");
                                  setActiveView("inventory");
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition"
                              >
                                GRN &amp; Yard
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveView("purchases")}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                              >
                                Purchase POs
                              </button>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                3. RA Billing &amp; Retention
                              </span>
                              <p className="font-extrabold text-slate-950 text-sm mt-1">
                                ₹{unreleasedRetentionInr.toLocaleString("en-IN")} Retention Escrow
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {unbilledExtrasCount} unbilled extras • ₹{totalDebtorsReceivablesInr.toLocaleString("en-IN")} collectible
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[11px]">
                              <button
                                type="button"
                                onClick={() => setModalOpen("sale")}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                              >
                                + RA Bill
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSalesTab("invoices");
                                  setActiveView("sales");
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                              >
                                Invoices
                              </button>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                                4. Approvals &amp; Compliance
                              </span>
                              <p className="font-extrabold text-slate-950 text-sm mt-1">
                                {pendingApprovalsCount} Approvals • {activeTendersCount} Bids
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Pending TDS Challan: ₹{pendingTdsChallanInr.toLocaleString("en-IN")}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[11px]">
                              <button
                                type="button"
                                onClick={() => setActiveView("approvals")}
                                className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
                              >
                                Review Queue
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveView("reports")}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
                              >
                                TDS &amp; P&amp;L
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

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
                          Proactive Business Operations Agent (Perceive → Reason → Act)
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
                          <span>{isAgenticLoading ? "Analyzing Business..." : "Run Agentic Scan"}</span>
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

                  {/* Primary Operations Grid — Branches/Units/Shops (Product-Based) vs Sites (Service-Based) */}
                  {data.businessProfile?.accountType === "product_based" ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                          {isMfgFocused ? (
                            <Factory className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Store className="w-4 h-4 text-emerald-600" />
                          )}
                          <span>
                            {isMfgFocused
                              ? "Active Manufacturing Units & Plants"
                              : hasMfgBranch || depotBranchCount > 0
                                ? "Active Branches, Units & Counters"
                                : "Active Retail Shops & Counters"}
                          </span>
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={() => setModalOpen("pos_bill")}
                            className="text-xs text-emerald-600 hover:underline font-semibold flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{isMfgFocused ? "New Dispatch / Bill" : "New POS Bill"}</span>
                          </button>
                          <button
                            onClick={handleOpenCreateShop}
                            className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Branch / Unit</span>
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

                      {productBranches.length === 0 ? (
                        <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                          {isMfgFocused ? (
                            <Factory className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
                          ) : (
                            <Store className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                          )}
                          <p className="text-sm font-bold text-slate-800">No Branches or Manufacturing Units Added Yet</p>
                          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                            Register a manufacturing unit, workshop, showroom, wholesale depot, or retail counter.
                          </p>
                          <button
                            onClick={handleOpenCreateShop}
                            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
                          >
                            + Add Branch / Unit
                          </button>
                        </div>
                      ) : (
                        <div className="grid md:grid-cols-3 gap-4">
                          {productBranches.map((shop) => {
                            const meta = getBranchMeta(shop.branchType);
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
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${meta.isManufacturing
                                          ? "text-indigo-700 bg-indigo-50 border-indigo-200"
                                          : shop.branchType === "wholesale_depot"
                                            ? "text-amber-800 bg-amber-50 border-amber-200"
                                            : "text-emerald-700 bg-emerald-50 border-emerald-200"
                                          }`}
                                      >
                                        {shop.branchType === "manufacturing_unit" ? (
                                          <Factory className="w-3 h-3" />
                                        ) : shop.branchType === "workshop_assembly" ? (
                                          <Wrench className="w-3 h-3" />
                                        ) : shop.branchType === "wholesale_depot" ? (
                                          <Warehouse className="w-3 h-3" />
                                        ) : (
                                          <Store className="w-3 h-3" />
                                        )}
                                        <span>{meta.shortLabel}</span>
                                      </span>
                                      <span className="text-[10px] font-mono font-bold text-slate-600 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                                        {shop.code}
                                      </span>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-sm mt-2">{shop.name}</h3>
                                    <p className="text-xs text-slate-500">{shop.location}, {shop.city}</p>
                                  </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                                  <span>{meta.isManufacturing ? "Dispatch" : "POS Today"}: <b className="text-emerald-700">₹{shopSalesSum.toLocaleString("en-IN")}</b></span>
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
                          {data.sites.map((site) => {
                            const fin = getSiteFinancials(site);
                            return (
                              <div
                                key={site.id}
                                onClick={() => {
                                  setSelectedSiteFilter(site.id);
                                  setActiveView("sites");
                                }}
                                className={`p-4 rounded-xl border cursor-pointer hover:border-blue-300 hover:shadow-md transition ${selectedSiteFilter === site.id
                                  ? "border-blue-500 bg-blue-50/30 ring-1 ring-blue-200"
                                  : "border-slate-100 bg-slate-50/50"
                                  }`}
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

                                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                                  <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5">
                                    <span className="text-slate-400 block">Billed</span>
                                    <b className="text-emerald-700">₹{(fin.siteBilledInr / 100000).toFixed(1)}L</b>
                                  </div>
                                  <div className="rounded-lg bg-white border border-slate-200/70 px-2.5 py-1.5">
                                    <span className="text-slate-400 block">Spent</span>
                                    <b className="text-slate-900">₹{(fin.liveSpentInr / 100000).toFixed(1)}L</b>
                                  </div>
                                </div>

                                <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                                  <span>Budget: <b>₹{(site.budget / 100000).toFixed(1)}L</b></span>
                                  <span>Manager: <b>{site.managerName}</b></span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ============================================================== */}
                  {/* EXECUTIVE VISUAL ANALYTICS (CASHFLOW RING, PAYMENT DONUT, STOCK & ORDERS) */}
                  {/* ============================================================== */}
                  <DashboardAnalyticsCharts
                    data={branchScopedData}
                    isSimpleMode={false}
                    totalSalesInr={totalSalesInr}
                    totalPurchasesInr={totalPurchasesInr}
                    totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                    totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                    setActiveView={setActiveView}
                  />
                </div>
              ))}

            {/* 2. SITES & PROJECTS */}
            {activeView === "sites" && (!isSimpleMode && data.businessProfile?.accountType !== "product_based" ? (
              <MidServiceProjectsView
                data={data}
                userRole={userRole}
                todayIsoDate={todayIsoDate}
                currentDayOfMonth={currentDayOfMonth}
                selectedSiteFilter={selectedSiteFilter}
                activeSiteName={activeServiceSite?.name || null}
                onSelectSiteFilter={(siteId) => setSelectedSiteFilter(siteId)}
                onClearLocationFilter={clearActiveLocationFilter}
                getSiteFinancials={getSiteFinancials}
                getStaffDayStatus={getStaffDayStatus}
                handleUpdateSiteProgress={handleUpdateSiteProgress}
                handleUpdateSiteDetails={handleUpdateSiteDetails}
                handleDeleteSite={handleDeleteSite}
                varSiteId={varSiteId}
                setVarSiteId={setVarSiteId}
                varKind={varKind}
                setVarKind={setVarKind}
                varTitle={varTitle}
                setVarTitle={setVarTitle}
                varAmount={varAmount}
                setVarAmount={setVarAmount}
                handleCreateSiteVariation={handleCreateSiteVariation}
                handleToggleVariationDone={handleToggleVariationDone}
                handleBillVariationToClient={handleBillVariationToClient}
                handleDeleteVariation={handleDeleteVariation}
                handleMarkSalePaid={handleMarkSalePaid}
                handleReleaseRetention={handleReleaseRetention}
                onOpenDprModal={handleOpenDprModal}
                onOpenNewProjectModal={(prefillClientName) => {
                  setSiteForm((prev) => ({ ...prev, clientName: prefillClientName || "" }));
                  setModalOpen("site");
                }}
                onOpenSaleForSite={(siteId, clientName) => {
                  setSaleForm((prev) => ({
                    ...prev,
                    siteId: String(siteId),
                    clientName,
                  }));
                  setModalOpen("sale");
                }}
                onOpenReceivePaymentForClient={(clientName, dueAmount) => {
                  setSelectedCustomerForPay({ name: clientName, dueAmount });
                  setModalOpen("customer_payment");
                }}
                onViewInvoiceSlip={(sale) => setSelectedInvoiceForBill(sale)}
                setActiveView={setActiveView}
                setModalOpen={setModalOpen}
                showToast={showToast}
              />
            ) : (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Projects & Construction Sites</h1>
                    <p className="text-xs text-slate-500 mt-1">Manage sites, budgets, assigned engineers and completion milestones.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeServiceSite && (
                      <button
                        type="button"
                        onClick={clearActiveLocationFilter}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition"
                      >
                        <span>Filter: {activeServiceSite.name}</span>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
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
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {data.sites.map((site) => {
                      const {
                        siteBilledInr,
                        liveSpentInr,
                        netMarginInr: siteNetMarginInr,
                      } = getSiteFinancials(site);
                      const remainingBudgetInr = site.budget - liveSpentInr;
                      const isOverBudget = remainingBudgetInr < 0;
                      const isSiteScoped = selectedSiteFilter === site.id;

                      return (
                        <div
                          key={site.id}
                          className={`bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between transition ${isSiteScoped ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"
                            }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                                {site.code}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <ModernSelect
                                  value={site.status}
                                  onChange={(e) =>
                                    handleUpdateSiteProgress(
                                      site.id,
                                      e.target.value === "completed" ? 100 : site.progressPercent,
                                      e.target.value as MockState["sites"][number]["status"]
                                    )
                                  }
                                  searchable={false}
                                  containerClassName="w-auto"
                                  className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 capitalize"
                                >
                                  <option value="planning">Planning</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="on_hold">On Hold</option>
                                  <option value="completed">Completed</option>
                                </ModernSelect>
                                {userRole === "owner" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSite(site.id, site.name)}
                                    title="Delete Site"
                                    className="p-1 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <h3 className="font-bold text-slate-950 text-lg mt-3">{site.name}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">{site.clientName}</p>
                            <p className="text-xs text-slate-600 mt-2 font-medium flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{site.location}, {site.city}</span>
                            </p>

                            <div className="mt-5 space-y-2 pt-4 border-t border-slate-100 text-xs">
                              <div className="flex justify-between">
                                <span className="text-slate-500">Contract Budget:</span>
                                <span className="font-bold text-slate-900">₹{site.budget.toLocaleString("en-IN")}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Actual Spent (Live):</span>
                                <span className={`font-bold ${isOverBudget ? "text-red-600" : "text-slate-900"}`}>
                                  ₹{liveSpentInr.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Client Billed vs Spent:</span>
                                <span className="font-bold text-slate-900">
                                  ₹{siteBilledInr.toLocaleString("en-IN")}{" "}
                                  <span className={siteNetMarginInr >= 0 ? "text-emerald-700" : "text-rose-600"}>
                                    ({siteNetMarginInr >= 0 ? "+" : ""}₹{siteNetMarginInr.toLocaleString("en-IN")})
                                  </span>
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Remaining Budget:</span>
                                <span className={`font-bold ${isOverBudget ? "text-red-600" : "text-emerald-700"}`}>
                                  ₹{remainingBudgetInr.toLocaleString("en-IN")}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Site Lead:</span>
                                <span className="font-semibold text-slate-800">{site.managerName}</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                            <div>
                              <div className="flex justify-between text-xs font-semibold mb-1">
                                <span>Work Done Progress</span>
                                <span className="font-extrabold text-slate-950">{site.progressPercent}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${site.progressPercent >= 100 ? "bg-emerald-600" : "bg-slate-900"}`}
                                  style={{ width: `${site.progressPercent}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSiteProgress(site.id, site.progressPercent - 10)}
                                  className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                                >
                                  -10%
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSiteProgress(site.id, site.progressPercent + 10)}
                                  className="px-2 py-1 rounded-lg bg-slate-100 text-slate-900 hover:bg-slate-200"
                                >
                                  +10%
                                </button>
                                {site.progressPercent < 100 && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateSiteProgress(site.id, 100, "completed")}
                                    className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                                  >
                                    ✓ Done
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSaleForm((prev) => ({
                                      ...prev,
                                      siteId: String(site.id),
                                      clientName: site.clientName || "",
                                    }));
                                    setModalOpen("sale");
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                                >
                                  + Bill Client
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSiteFilter(site.id);
                                    setActiveView("reports");
                                    showToast(`Opened ledger for "${site.name}"`);
                                  }}
                                  className="ml-auto px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                                >
                                  {isSimpleMode ? "View Hisab →" : "Open Site Ledger →"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Site Extra Work Variations (Badlav) & Pending Snag / Service Checklist */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-950">
                        {isSimpleMode
                          ? "Extra Client Work (Badlav) & Pending Snag List (Baki Kaam)"
                          : "Scope Variations, Snag Checklist & Service Visits"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Never forget verbal extra work or pending snag fixes — bill client extras directly in 1 click.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleCreateSiteVariation}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                  >
                    <ModernSelect
                      value={varSiteId || String(activeServiceSite?.id || data.sites[0]?.id || "")}
                      onChange={(e) => setVarSiteId(e.target.value)}
                      containerClassName="col-span-1 sm:col-span-3"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      {data.sites.length === 0 ? (
                        <option value="1">Main Site</option>
                      ) : (
                        data.sites.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))
                      )}
                    </ModernSelect>
                    <ModernSelect
                      value={varKind}
                      onChange={(e) => setVarKind(e.target.value as "extra_work" | "snag_task")}
                      searchable={false}
                      containerClassName="col-span-1 sm:col-span-2"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      <option value="extra_work">{isSimpleMode ? "Extra Work (Badlav)" : "Billable Extra Work"}</option>
                      <option value="snag_task">{isSimpleMode ? "Snag / Visit (Baki)" : "Snag / Punch Item"}</option>
                    </ModernSelect>
                    <input
                      type="text"
                      required
                      placeholder={
                        varKind === "extra_work"
                          ? "e.g. 2 extra switchboards / marble border extension"
                          : "e.g. Fix kitchen tap leak / final touch-up"
                      }
                      value={varTitle}
                      onChange={(e) => setVarTitle(e.target.value)}
                      className="col-span-2 sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                    />
                    {varKind === "extra_work" && (
                      <input
                        type="number"
                        min="0"
                        placeholder="Extra ₹"
                        value={varAmount}
                        onChange={(e) => setVarAmount(e.target.value)}
                        className="col-span-1 sm:col-span-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                      />
                    )}
                    <button
                      type="submit"
                      className={`${varKind === "extra_work" ? "col-span-1 sm:col-span-2" : "col-span-2 sm:col-span-3"
                        } px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition`}
                    >
                      + Log Item
                    </button>
                  </form>

                  {(() => {
                    const list = (data.siteVariations || []).filter((v) =>
                      activeServiceSite ? v.siteId === activeServiceSite.id || v.siteName === activeServiceSite.name : true
                    );
                    if (list.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 text-center py-4">
                          No extra work variations or snags logged yet.
                        </p>
                      );
                    }
                    return (
                      <div className="divide-y divide-slate-100 text-xs">
                        {list.map((v) => (
                          <div key={v.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${v.kind === "extra_work"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-100 text-blue-800"
                                  }`}
                              >
                                {v.kind === "extra_work" ? "Extra Work" : "Snag / Task"}
                              </span>
                              <span className={`font-bold ${v.status === "done" ? "line-through text-slate-400" : "text-slate-900"}`}>
                                {v.title}
                              </span>
                              <span className="text-slate-400">• {v.siteName}</span>
                              {v.amount > 0 && (
                                <span className="font-extrabold text-slate-900">
                                  ₹{v.amount.toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-bold">
                              {v.kind === "extra_work" && v.amount > 0 && v.status !== "billed" && (
                                <button
                                  type="button"
                                  onClick={() => handleBillVariationToClient(v)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                                >
                                  + Bill Client
                                </button>
                              )}
                              {v.status === "billed" ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Billed ✓
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleVariationDone(v.id)}
                                  className={`px-2.5 py-1 rounded-lg border ${v.status === "done"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                    }`}
                                >
                                  {v.status === "done" ? "✓ Done" : "Mark Done"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteVariation(v.id)}
                                className="p-1 text-slate-400 hover:text-red-600"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            ))}

            {/* 3A. BRANCHES, MANUFACTURING UNITS, RETAIL SHOPS & SHOWROOMS MODULE */}
            {activeView === "shops" && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-2 ${isMfgFocused
                        ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200"
                        }`}
                    >
                      {isMfgFocused ? (
                        <Factory className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <Store className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>
                        {isMfgFocused
                          ? "Manufacturing Plants, Workshops & Dispatch Units"
                          : hasMfgBranch || depotBranchCount > 0
                            ? "Manufacturing Units, Depots & Retail Counters"
                            : "Commercial Retail & Material Counters"}
                      </span>
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-950">
                      {isMfgFocused
                        ? "Plants, Workshops & Dispatch Billing"
                        : hasMfgBranch || depotBranchCount > 0
                          ? "Branches, Units & Counter Billing"
                          : "Shops & Counter POS Billing"}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      {isMfgFocused
                        ? "Manage factory units, fabrication workshops, godown stock, and direct factory dispatch bills."
                        : "Manage manufacturing units, workshops, showrooms, wholesale depots, and instant counter POS billing."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setModalOpen("pos_bill")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm hover:bg-emerald-700 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isMfgFocused ? "Log Dispatch / Sale" : "New POS Counter Sale"}</span>
                    </button>
                    <button
                      onClick={() => setModalOpen("warehouse")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition"
                    >
                      <Warehouse className="w-3.5 h-3.5" />
                      <span>Add Warehouse</span>
                    </button>
                    <button
                      onClick={handleOpenCreateShop}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Branch / Unit</span>
                    </button>
                  </div>
                </div>

                {/* Branch / Unit Metric Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">Active Business Units</span>
                    <p className="text-xl sm:text-2xl font-bold text-slate-950 mt-1 whitespace-nowrap truncate">{branchUnitCountTitle}</p>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">{branchBreakdownSummary}</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">
                      {isMfgFocused ? "Today's Dispatch & Bills" : "Today's Counter Billed"}
                    </span>
                    <p className="text-2xl font-bold text-emerald-700 mt-1">
                      ₹{(data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">{data.shopSales?.length || 0} Receipts Issued</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-semibold text-slate-500">
                      {isMfgFocused ? "Monthly Target Output" : "Monthly Branch Turnover"}
                    </span>
                    <p className="text-2xl font-bold text-slate-950 mt-1">
                      ₹{((productBranches.reduce((acc, s) => acc + (s.monthlyTurnoverInr || 0), 0)) / 100000).toFixed(1)}L
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Cumulative Target</p>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm">
                    <span className="text-xs font-semibold text-blue-900">Payment Modes</span>
                    <p className="text-sm font-bold text-blue-950 mt-1">UPI (QR) • Cash • Card</p>
                    <p className="text-[11px] text-blue-700 mt-1">Instant GST Receipt Ready</p>
                  </div>
                </div>

                {/* Branches / Units Cards Grid */}
                {productBranches.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                    {isMfgFocused ? (
                      <Factory className="w-9 h-9 text-indigo-500 mx-auto mb-2.5" />
                    ) : (
                      <Store className="w-9 h-9 text-emerald-500 mx-auto mb-2.5" />
                    )}
                    <h3 className="text-sm font-bold text-slate-900">No Branches or Manufacturing Units Added Yet</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Click &quot;Add Branch / Unit&quot; to register a Manufacturing Unit, Workshop, Wholesale Depot, Retail Shop, or Showroom.
                    </p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    {productBranches.map((shp) => {
                      const meta = getBranchMeta(shp.branchType);
                      return (
                        <div key={shp.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded border inline-flex items-center gap-1 ${meta.isManufacturing
                                    ? "text-indigo-700 bg-indigo-50 border-indigo-200"
                                    : shp.branchType === "wholesale_depot"
                                      ? "text-amber-800 bg-amber-50 border-amber-200"
                                      : "text-emerald-700 bg-emerald-50 border-emerald-200"
                                    }`}
                                >
                                  {shp.branchType === "manufacturing_unit" ? (
                                    <Factory className="w-3 h-3" />
                                  ) : shp.branchType === "workshop_assembly" ? (
                                    <Wrench className="w-3 h-3" />
                                  ) : shp.branchType === "wholesale_depot" ? (
                                    <Warehouse className="w-3 h-3" />
                                  ) : (
                                    <Store className="w-3 h-3" />
                                  )}
                                  <span>{meta.shortLabel}</span>
                                </span>
                                <span className="text-xs font-mono font-bold text-slate-600 px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                  {shp.code}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 capitalize">
                                  {shp.status}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditShop(shp)}
                                  title="Edit branch or change unit type"
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteShop(shp.id, shp.name)}
                                  title="Delete branch"
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <h3 className="font-bold text-slate-950 text-base mt-3">{shp.name}</h3>
                            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{shp.location}, {shp.city}</span>
                            </p>
                            <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                              <p>{meta.managerLabel}: <b>{shp.managerName}</b></p>
                              <p>Phone: <b>{shp.phone}</b></p>
                              <p>
                                {meta.isManufacturing ? "Est. Monthly Output Target: " : "Est. Monthly Turnover: "}
                                <b>₹{(shp.monthlyTurnoverInr / 100000).toFixed(1)} Lakhs</b>
                              </p>
                            </div>
                          </div>
                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setPosForm((prev) => ({ ...prev, shopId: String(shp.id) }));
                                  setModalOpen("pos_bill");
                                }}
                                className={`px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition ${meta.isManufacturing
                                  ? "bg-indigo-600 hover:bg-indigo-700"
                                  : "bg-emerald-600 hover:bg-emerald-700"
                                  }`}
                              >
                                {meta.actionText}
                              </button>
                              {meta.isManufacturing && (
                                <button
                                  onClick={() => setModalOpen("issue")}
                                  className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition"
                                >
                                  Issue Raw Material
                                </button>
                              )}
                            </div>
                            <span className="text-xs text-slate-400">{meta.statusText}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Today's Counter / Dispatch Sales Register */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <h3 className="font-bold text-slate-900 text-sm">
                      {isMfgFocused ? "Today's Factory Dispatch & Sales Bills" : "Today's Retail Counter Sales & POS Receipts"}
                    </h3>
                    <span className="text-xs text-slate-500">{data.shopSales?.length || 0} Bills Logged</span>
                  </div>
                  {(!data.shopSales || data.shopSales.length === 0) ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No POS bills generated yet. Click &quot;+ New POS Counter Sale&quot; to issue a bill.
                    </div>
                  ) : (
                    <>
                      {/* Mobile POS Counter Receipt Cards */}
                      <div className="md:hidden divide-y divide-slate-100">
                        {data.shopSales.map((s) => (
                          <div key={s.id} className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono font-extrabold text-slate-900 text-xs">{s.billNumber}</span>
                                  <span className="px-2 py-0.5 rounded-full font-mono font-bold text-[10px] bg-slate-100 text-slate-800">
                                    {s.paymentMode}
                                  </span>
                                </div>
                                <p className="font-bold text-slate-950 text-sm mt-1 truncate">
                                  {s.customerBusinessName || s.customerName}
                                </p>
                                {(s.customerBusinessName || s.customerPhone) && (
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {s.customerBusinessName ? `${s.customerName} • ` : ""}{s.customerPhone}
                                  </p>
                                )}
                                {s.customerGstin && (
                                  <span className="inline-block mt-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    GSTIN: {s.customerGstin}
                                  </span>
                                )}
                              </div>
                              <span className="font-extrabold text-emerald-700 text-base shrink-0 tabular-nums">
                                ₹{s.totalAmount.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                              <b className="text-slate-800">{s.shopName}:</b> {s.itemsSummary}
                            </p>
                            <button
                              type="button"
                              onClick={() => setSelectedShopBillForPrint(s)}
                              className="w-full py-2.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98] transition flex items-center justify-center gap-1.5"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>View Receipt Slip</span>
                            </button>
                          </div>
                        ))}
                      </div>
                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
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
                                <td className="px-5 py-4">
                                  <div className="font-semibold text-slate-900">{s.customerBusinessName || s.customerName}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {s.customerBusinessName ? `${s.customerName} • ` : ""}{s.customerPhone}
                                  </div>
                                  {s.customerGstin && (
                                    <span className="inline-block mt-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                      GSTIN: {s.customerGstin}
                                    </span>
                                  )}
                                </td>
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
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 3B. WAREHOUSE & MULTI-LOCATION INVENTORY SUITE (WITH EASY MODE FOR SMALL LOCAL BUSINESSES) */}
            {activeView === "inventory" && isEasyStockActive && (
              <EasyStockView
                data={data}
                isMfgFocused={isMfgFocused}
                userRole={userRole}
                filteredInventory={filteredInventory}
                selectedWarehouseFilter={selectedWarehouseFilter}
                setSelectedWarehouseFilter={setSelectedWarehouseFilter}
                setModalOpen={setModalOpen}
                setShowAdvancedInventory={(val) =>
                  setInventoryMode(
                    (typeof val === "function" ? val(!isEasyStockActive) : val) ? "warehouse" : "easy"
                  )
                }
                setInventoryForm={setInventoryForm}
                handleQuickAdjustStock={handleQuickAdjustStock}
                handleUndoStockMovement={handleUndoStockMovement}
                easyStockLogs={easyStockLogs}
                handleUpdateInventoryFull={handleUpdateInventoryFull}
                handleDeleteInventoryItem={handleDeleteInventoryItem}
                setChatInput={setChatInput}
                setActiveView={setActiveView}
                onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
                onLoadStarterPack={handleLoadStarterInventory}
                isSimpleMode={isSimpleMode}
                onQuickAddProduct={handleQuickAddProduct}
                onQuickBillProduct={(item) => {
                  setPosForm((prev) => ({
                    ...prev,
                    inventoryItemId: String(item.id),
                    quantity: "1",
                    itemsSummary: `1 ${item.unit} ${item.name}`,
                    totalAmount: String(Math.round(item.unitCost)),
                  }));
                  setModalOpen("pos_bill");
                }}
                showToast={showToast}
              />
            )}

            {activeView === "inventory" && !isEasyStockActive && !isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
              <MidServiceInventoryView
                data={data}
                filteredInventory={filteredInventory}
                userRole={userRole}
                activeServiceSite={activeServiceSite}
                onClearLocationFilter={clearActiveLocationFilter}
                selectedWarehouseFilter={selectedWarehouseFilter}
                setSelectedWarehouseFilter={setSelectedWarehouseFilter}
                inventoryTab={inventoryTab}
                setInventoryTab={setInventoryTab}
                totalInventoryValuationInr={totalInventoryValuationInr}
                exportMidStockCSV={exportMidStockCSV}
                setModalOpen={setModalOpen}
                onAddStockToWarehouse={(whId) => {
                  setInventoryForm((prev) => ({ ...prev, siteId: `wh:${whId}` }));
                  setModalOpen("inventory");
                }}
                onPrefillIssueModal={({ location, itemName, unit }) => {
                  setIssueForm((prev) => ({
                    ...prev,
                    ...(location ? { location } : {}),
                    ...(itemName ? { itemName } : {}),
                    ...(unit ? { unit } : {}),
                    quantity: "",
                  }));
                  setModalOpen("issue");
                }}
                onPrefillTransferModal={({ fromLocation, itemName, unit }) => {
                  setTransferForm((prev) => ({
                    ...prev,
                    ...(fromLocation ? { fromLocation } : {}),
                    ...(itemName ? { itemName } : {}),
                    ...(unit ? { unit } : {}),
                    quantity: "",
                  }));
                  setModalOpen("transfer");
                }}
                onPrefillPurchaseModal={(item) => {
                  const suggestedQty = Math.max(item.minThreshold * 2 - item.currentStock, item.minThreshold, 10);
                  setPurchaseForm((prev) => ({
                    ...prev,
                    siteId: item.warehouseId ? `wh:${item.warehouseId}` : String(item.siteId || ""),
                    itemsSummary: `${suggestedQty} ${item.unit} ${item.name}`,
                    totalAmount: item.unitCost > 0 ? String(suggestedQty * item.unitCost) : prev.totalAmount,
                  }));
                  setModalOpen("purchase");
                }}
                handleQuickAdjustStock={handleQuickAdjustStock}
                handleUpdateInventoryFull={handleUpdateInventoryFull}
                handleDeleteInventoryItem={handleDeleteInventoryItem}
                handleDeleteWarehouse={handleDeleteWarehouse}
                handleUpdateWarehouse={handleUpdateWarehouse}
                handleReceiveTransfer={handleReceiveTransfer}
                handleUpdateGrnQcStatus={handleUpdateGrnQcStatus}
                easyStockLogs={easyStockLogs}
                handleUndoStockMovement={handleUndoStockMovement}
                onPrefillGrnModal={(destination) => {
                  setGrnForm((prev) => ({
                    ...prev,
                    ...(destination ? { destination } : {}),
                    quantity: "",
                  }));
                  setModalOpen("grn");
                }}
                showToast={showToast}
              />
            )}

            {activeView === "inventory" && !isEasyStockActive && (isSimpleMode || data.businessProfile?.accountType === "product_based") && (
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
                    {(isSimpleMode || data.businessProfile?.accountType === "product_based") && (
                      <button
                        type="button"
                        onClick={() => setInventoryMode("easy")}
                        className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
                      >
                        ⚡ Easy Stock Mode
                      </button>
                    )}
                    {activeServiceSite && (
                      <button
                        type="button"
                        onClick={clearActiveLocationFilter}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition"
                      >
                        <span>Site Filter: {activeServiceSite.name}</span>
                        <X className="w-3.5 h-3.5" />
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
                      <>
                        <button
                          type="button"
                          onClick={exportMidStockCSV}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                        >
                          <Download className="w-3.5 h-3.5 text-blue-600" />
                          <span>Export Stock CSV</span>
                        </button>
                        <button
                          onClick={() => setModalOpen("inventory")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Add Stock Item</span>
                        </button>
                      </>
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
                      <>
                        {/* Mobile Inventory Cards */}
                        <div className="md:hidden space-y-3">
                          {filteredInventory.map((item) => (
                            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="font-extrabold text-slate-950 text-sm leading-snug">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                    HSN: {item.hsnCode || "2523"} • Batch: {item.batchNo || "BATCH-01"}
                                  </p>
                                </div>
                                {item.status === "low_stock" ? (
                                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200 inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    Low
                                  </span>
                                ) : (
                                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                                    Healthy
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold">{item.category}</span>
                                <span className="text-slate-500 truncate">{item.warehouseName || item.siteName} ({item.storageBay || "Main Rack A"})</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                                <div>
                                  <span className="text-[10px] text-slate-400 block">In Stock</span>
                                  <b className="text-slate-950">{item.currentStock} {item.unit}</b>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Rate</span>
                                  <b className="text-slate-800">₹{item.unitCost.toLocaleString("en-IN")}</b>
                                </div>
                                <div className="text-right">
                                  <span className="text-[10px] text-slate-400 block">Worth</span>
                                  <b className="text-emerald-700">₹{(item.currentStock * item.unitCost).toLocaleString("en-IN")}</b>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {/* Desktop Table */}
                        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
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
                      </>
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
                {inventoryTab === "transfers" && (() => {
                  const needle = activeServiceSite?.name.toLowerCase() || "";
                  const scopedTransfers = activeServiceSite
                    ? (data.stockTransfers || []).filter(
                      (t) =>
                        t.fromLocation.toLowerCase().includes(needle) ||
                        t.toLocation.toLowerCase().includes(needle)
                    )
                    : data.stockTransfers || [];
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <h3 className="font-bold text-slate-900 text-sm">
                          Material Transfer Notes (Inter-Site &amp; Central Yard Logistics)
                          {activeServiceSite ? ` — ${activeServiceSite.name}` : ""}
                        </h3>
                        <button
                          onClick={() => setModalOpen("transfer")}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          + New Transfer
                        </button>
                      </div>
                      {scopedTransfers.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          {activeServiceSite ? (
                            <span>
                              No transfers matched <b>{activeServiceSite.name}</b>.{" "}
                              <button type="button" onClick={clearActiveLocationFilter} className="text-blue-600 font-bold underline">
                                Show all sites
                              </button>
                            </span>
                          ) : (
                            'No material transfer notes logged. Click "+ Create Material Transfer" to transfer items between warehouses and sites.'
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="md:hidden divide-y divide-slate-100">
                            {scopedTransfers.map((t) => (
                              <div key={t.id} className="p-4 space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <span className="font-mono font-bold text-slate-900 text-xs">{t.transferNo}</span>
                                    <span className="text-[11px] text-slate-400 ml-2">{t.transferDate}</span>
                                    <p className="font-extrabold text-slate-950 text-sm mt-0.5">
                                      {t.quantity} {t.unit} — {t.itemName}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize shrink-0 ${t.status === "received"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-amber-50 text-amber-700 border border-amber-200"
                                      }`}
                                  >
                                    {t.status.replace("_", " ")}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-600">
                                  <b>{t.fromLocation}</b> → <b className="text-blue-700">{t.toLocation}</b>
                                </p>
                                <p className="text-[10px] font-mono text-slate-500">{t.vehicleNo} • {t.challanNo}</p>
                                {t.status === "in_transit" && (
                                  <button
                                    onClick={() => handleReceiveTransfer(t.id)}
                                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition"
                                  >
                                    Confirm Arrival
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          <div className="hidden md:block overflow-x-auto">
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
                                {scopedTransfers.map((t) => (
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
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}

                {/* TAB 3: GOODS RECEIPT NOTES (GRN) */}
                {inventoryTab === "grn" && (() => {
                  const needle = activeServiceSite?.name.toLowerCase() || "";
                  const scopedGrns = activeServiceSite
                    ? (data.goodsReceiptNotes || []).filter((g) => g.destination.toLowerCase().includes(needle))
                    : data.goodsReceiptNotes || [];
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <h3 className="font-bold text-slate-900 text-sm">
                          Inward Goods Receipt Notes (Vendor PO Inward &amp; QC)
                          {activeServiceSite ? ` — ${activeServiceSite.name}` : ""}
                        </h3>
                        <button
                          onClick={() => setModalOpen("grn")}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          + New GRN
                        </button>
                      </div>
                      {scopedGrns.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          {activeServiceSite ? (
                            <span>
                              No GRNs matched <b>{activeServiceSite.name}</b>.{" "}
                              <button type="button" onClick={clearActiveLocationFilter} className="text-blue-600 font-bold underline">
                                Show all sites
                              </button>
                            </span>
                          ) : (
                            'No Goods Receipt Notes generated yet. Click "+ Log Inward GRN Receipt" to inspect inward materials.'
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="md:hidden divide-y divide-slate-100">
                            {scopedGrns.map((g) => (
                              <div key={g.id} className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-bold text-slate-900 text-xs">{g.grnNo} (PO {g.poNumber})</span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${g.qcStatus === "passed"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-red-50 text-red-700 border border-red-200"
                                      }`}
                                  >
                                    QC {g.qcStatus}
                                  </span>
                                </div>
                                <p className="font-extrabold text-slate-950 text-sm">{g.quantity} {g.unit} — {g.itemName}</p>
                                <p className="text-[11px] text-slate-600">
                                  Vendor: <b>{g.vendorName}</b> • {g.destination}
                                </p>
                                <p className="text-[10px] text-slate-400">Inspected by {g.receivedBy}</p>
                              </div>
                            ))}
                          </div>
                          <div className="hidden md:block overflow-x-auto">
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
                                {scopedGrns.map((g) => (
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
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}

                {/* TAB 4: MATERIAL ISSUE SLIPS (MIS) */}
                {inventoryTab === "issues" && (() => {
                  const needle = activeServiceSite?.name.toLowerCase() || "";
                  const scopedIssues = activeServiceSite
                    ? (data.materialIssues || []).filter((m) => m.location.toLowerCase().includes(needle))
                    : data.materialIssues || [];
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <h3 className="font-bold text-slate-900 text-sm">
                          Material Issue Slips (Subcontractor &amp; Gang Consumption)
                          {activeServiceSite ? ` — ${activeServiceSite.name}` : ""}
                        </h3>
                        <button
                          onClick={() => setModalOpen("issue")}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          + New Issue Slip
                        </button>
                      </div>
                      {scopedIssues.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          {activeServiceSite ? (
                            <span>
                              No issue slips matched <b>{activeServiceSite.name}</b>.{" "}
                              <button type="button" onClick={clearActiveLocationFilter} className="text-blue-600 font-bold underline">
                                Show all sites
                              </button>
                            </span>
                          ) : (
                            'No material issue slips logged. Click "+ Issue Material (MIS)" to dispatch stock to site contractors.'
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="md:hidden divide-y divide-slate-100">
                            {scopedIssues.map((m) => (
                              <div key={m.id} className="p-4 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-bold text-slate-900 text-xs">{m.misNo}</span>
                                  <span className="text-[11px] text-slate-400">{m.date}</span>
                                </div>
                                <p className="font-extrabold text-slate-950 text-sm">{m.quantity} {m.unit} — {m.itemName}</p>
                                <p className="text-[11px] text-slate-700">
                                  To: <b>{m.contractorOrGang}</b> • <span className="text-blue-700 font-semibold">{m.workPackage}</span>
                                </p>
                                <p className="text-[10px] text-slate-500">{m.location} • By {m.issuedBy}</p>
                              </div>
                            ))}
                          </div>
                          <div className="hidden md:block overflow-x-auto">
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
                                {scopedIssues.map((m) => (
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
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* 4. STAFF, LABOR & ATTENDANCE */}
            {activeView === "staff" && (() => {
              const isProductAcc = data.businessProfile?.accountType === "product_based";
              const staffList = branchScopedData.staff;
              if (!isSimpleMode) {
                return (
                  <MidAttendanceView
                    staffList={staffList}
                    isProductAcc={isProductAcc}
                    userRole={userRole}
                    todayIsoDate={todayIsoDate}
                    currentYearMonth={currentYearMonth}
                    activeLocationLabel={activeLocationLabel}
                    onClearLocationFilter={clearActiveLocationFilter}
                    getStaffDayStatusForDate={getStaffDayStatusForDate}
                    getStaffAttendanceSummary={getStaffAttendanceSummary}
                    handleSetStaffAttendance={handleSetStaffAttendance}
                    handleMarkAllPresentOnDate={handleMarkAllPresentToday}
                    handleFillUnmarkedMonthPresent={handleFillUnmarkedMonthPresent}
                    handleAddStaffAdvance={handleAddStaffAdvance}
                    handleAddStaffOvertime={handleAddStaffOvertime}
                    handleRecordStaffPayment={handleRecordStaffPayment}
                    handleDeleteStaffPayment={handleDeleteStaffPayment}
                    handleDeleteStaff={handleDeleteStaff}
                    exportStaffCSV={exportStaffCSV}
                    setSelectedStaffForPayslip={setSelectedStaffForPayslip}
                    setModalOpen={setModalOpen}
                  />
                );
              }
              return (
                <div className="space-y-6 max-w-7xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-slate-950">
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
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                      {staffList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const targetSt = staffList.find((x) => String(x.id) === quickPayStaffId) || staffList[0];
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
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-xs hover:bg-amber-600 transition"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>+ Pay / Kharch</span>
                        </button>
                      )}
                      {staffList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMarkAllPresentToday(staffList.map((s) => s.id))}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark All Present Today</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => exportStaffCSV()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                      >
                        <Download className="w-3.5 h-3.5 text-blue-600" />
                        <span>Export Payroll CSV</span>
                      </button>
                      <button
                        onClick={() => setModalOpen("staff")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isProductAcc ? "Add Staff" : "Add Staff / Labor"}</span>
                      </button>
                    </div>
                  </div>

                  {staffList.length > 0 && !isSimpleMode && !isProductAcc && (() => {
                    const presentCount = staffList.filter(
                      (st) => getStaffDayStatus(st, currentDayOfMonth) === "present"
                    ).length;
                    const salariedCount = staffList.filter((st) => st.roleType === "monthly_staff").length;
                    const gangLaborCount = staffList.length - salariedCount;
                    const accruedPayrollInr = staffList.reduce(
                      (acc, st) => acc + getStaffAttendanceSummary(st).earnedSalary,
                      0
                    );
                    const totalAdvInr = staffList.reduce((acc, st) => acc + (st.advancePaid || 0), 0);
                    return (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500">Present Today</span>
                          <p className="text-xl font-extrabold text-emerald-700 mt-1">
                            {presentCount} / {staffList.length}
                          </p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500">Engineers &amp; Staff</span>
                          <p className="text-xl font-extrabold text-slate-950 mt-1">{salariedCount} Monthly</p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500">NMR &amp; Contractor Gangs</span>
                          <p className="text-xl font-extrabold text-slate-950 mt-1">{gangLaborCount} Crews</p>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500">Accrued Payroll (Net Adv)</span>
                          <p className="text-xl font-extrabold text-slate-950 mt-1">
                            ₹{Math.max(0, accruedPayrollInr - totalAdvInr).toLocaleString("en-IN")}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            Advances: ₹{totalAdvInr.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {staffList.length > 0 && showQuickStaffPay && (() => {
                    const pickedStaff = staffList.find((x) => String(x.id) === quickPayStaffId) || staffList[0];
                    const pickedSummary = pickedStaff ? getStaffAttendanceSummary(pickedStaff) : null;
                    return (
                      <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-extrabold text-slate-950 text-sm">Quick Employee Payment, Salary &amp; Kharch</h3>
                            <p className="text-[11px] text-slate-500">Record daily Kharch (advance), Salary payout, or Overtime in 2 taps.</p>
                          </div>
                          <button type="button" onClick={() => setShowQuickStaffPay(false)} className="p-1 text-slate-400 hover:text-slate-700">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Employee / Staff</label>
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
                                  className={`py-1.5 rounded-lg text-[11px] transition ${quickPayType === t ? "bg-slate-900 text-white" : "text-slate-600"}`}
                                >
                                  {t === "kharch" ? "Kharch" : t === "overtime" ? "OT" : "Salary"}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Amount &amp; Mode</label>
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
                                onChange={(e) => setQuickPayMode(e.target.value as "CASH" | "UPI" | "BANK")}
                                className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                              >
                                <option value="CASH">Cash</option>
                                <option value="UPI">UPI</option>
                                <option value="BANK">Bank</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Payment Date</label>
                            <input
                              type="date"
                              value={quickPayDate}
                              max={todayIsoDate}
                              onChange={(e) => setQuickPayDate(e.target.value || todayIsoDate)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Note (Optional)</label>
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
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                              <label className="text-[11px] font-bold text-indigo-900 shrink-0">Link to Theka Job:</label>
                              <select
                                value={quickPayThekaId}
                                onChange={(e) => setQuickPayThekaId(e.target.value)}
                                className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/60 text-xs font-semibold text-indigo-950 max-w-full"
                              >
                                <option value="">General / Overall Account</option>
                                {tInfo.jobs.map((job) => (
                                  <option key={job.id} value={String(job.id)}>
                                    {job.thekaNo} · {job.formattedDate} · {job.description} (₹{job.amount.toLocaleString("en-IN")} · Left ₹{job.leftAmount.toLocaleString("en-IN")})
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
                              {pickedStaff.name}: Earned <b>+₹{pickedSummary.earnedSalary.toLocaleString("en-IN")}</b> − Minus <b>₹{(pickedSummary.pfDeduction + pickedSummary.advancePaid + pickedSummary.salaryPaid).toLocaleString("en-IN")}</b> (Kharch ₹{pickedSummary.advancePaid.toLocaleString("en-IN")} + Paid ₹{pickedSummary.salaryPaid.toLocaleString("en-IN")}) ={" "}
                              {pickedSummary.advanceRecoveryDue > 0 ? (
                                <b className="text-amber-700">Adv Left ₹{pickedSummary.advanceRecoveryDue.toLocaleString("en-IN")}</b>
                              ) : (
                                <b className="text-emerald-700">Left ₹{pickedSummary.balanceDue.toLocaleString("en-IN")}</b>
                              )}
                            </span>
                          )}
                        </div>
                        {pickedStaff && pickedSummary && (() => {
                          const quickLedger = buildStaffPaymentLedger(pickedStaff, pickedSummary);
                          const qThekas = buildStaffThekaTracker(pickedStaff);
                          if (quickLedger.entries.length === 0) return null;
                          const filteredEntries = quickLedger.entries.filter((entry) => {
                            if (quickHistoryThekaFilter === "all") return true;
                            if (quickHistoryThekaFilter === "general") return !entry.thekaId;
                            return String(entry.thekaId) === quickHistoryThekaFilter;
                          });
                          return (
                            <div className="pt-2.5 border-t border-slate-100 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  {pickedStaff.name} — Payment History (By Theka No &amp; Date)
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">
                                  {filteredEntries.length} / {quickLedger.entries.length} entries
                                </span>
                              </div>
                              {qThekas.jobs.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() => setQuickHistoryThekaFilter("all")}
                                    className={`px-2 py-0.5 rounded-full border ${quickHistoryThekaFilter === "all" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"}`}
                                  >
                                    All
                                  </button>
                                  {qThekas.jobs.map((job) => (
                                    <button
                                      key={job.id}
                                      type="button"
                                      onClick={() => setQuickHistoryThekaFilter(String(job.id))}
                                      className={`px-2 py-0.5 rounded-full border font-mono ${quickHistoryThekaFilter === String(job.id) ? "bg-indigo-700 text-white border-indigo-700" : "bg-indigo-50 text-indigo-800 border-indigo-200"}`}
                                    >
                                      {job.thekaNo}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => setQuickHistoryThekaFilter("general")}
                                    className={`px-2 py-0.5 rounded-full border ${quickHistoryThekaFilter === "general" ? "bg-slate-700 text-white border-slate-700" : "bg-slate-50 text-slate-600 border-slate-200"}`}
                                  >
                                    General
                                  </button>
                                </div>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">
                                {filteredEntries.map((entry) => (
                                  <div key={entry.id} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">{entry.formattedDate}</span>
                                        {entry.thekaNo ? (
                                          <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">
                                            {entry.thekaNo}{entry.thekaDescription ? ` · ${entry.thekaDescription}` : ""}
                                          </span>
                                        ) : qThekas.jobs.length > 0 ? (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9px] font-bold">General (Unassigned)</span>
                                        ) : null}
                                        <span className={`font-extrabold ${entry.effectSign === "+" ? "text-blue-700" : entry.type === "kharch" ? "text-amber-700" : "text-emerald-700"}`}>
                                          {entry.effectSign}₹{entry.amount.toLocaleString("en-IN")}
                                        </span>
                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${entry.type === "kharch" ? "bg-amber-100 text-amber-800" : entry.type === "overtime" ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"}`}>
                                          {entry.type === "kharch" ? "Kharch" : entry.type === "overtime" ? "OT" : "Salary"}
                                        </span>
                                        <span className="text-[10px] text-slate-400">{entry.paymentMode}</span>
                                      </div>
                                      {entry.note && <p className="text-[10px] text-slate-500 truncate mt-0.5">{entry.note}</p>}
                                      {qThekas.jobs.length > 0 && (
                                        <div className="mt-1 flex items-center gap-1">
                                          <span className="text-[9px] font-bold text-slate-400">For:</span>
                                          <select
                                            value={entry.thekaId ? String(entry.thekaId) : ""}
                                            onChange={(e) => handleAssignPaymentTheka(pickedStaff.id, entry.id, e.target.value ? Number(e.target.value) : undefined)}
                                            className="px-1.5 py-0.5 rounded border border-indigo-200 bg-white text-[9px] font-bold text-indigo-900 max-w-[180px]"
                                          >
                                            <option value="">General Account</option>
                                            {qThekas.jobs.map((job) => (
                                              <option key={job.id} value={String(job.id)}>
                                                {job.thekaNo} · {job.description}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className={`text-[10px] font-extrabold tabular-nums ${entry.runningLeftAfter < 0 ? "text-rose-700" : "text-slate-700"}`}>
                                        {entry.runningLeftAfter < 0
                                          ? `Adv ₹${Math.abs(entry.runningLeftAfter).toLocaleString("en-IN")}`
                                          : `Left ₹${entry.runningLeftAfter.toLocaleString("en-IN")}`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteStaffPayment(pickedStaff.id, entry.id)}
                                        className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                                        title="Delete entry"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}

                  {staffList.length > 0 && (() => {
                    const totalEarned = staffList.reduce((a, st) => a + getStaffAttendanceSummary(st).earnedSalary, 0);
                    const totalKharch = staffList.reduce((a, st) => a + (st.advancePaid || 0), 0);
                    const totalPaid = staffList.reduce((a, st) => a + (st.salaryPaid || 0), 0);
                    const totalDue = staffList.reduce((a, st) => a + getStaffAttendanceSummary(st).balanceDue, 0);
                    const totalAdvRecovery = staffList.reduce((a, st) => a + getStaffAttendanceSummary(st).advanceRecoveryDue, 0);
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                          <span className="text-[11px] font-semibold text-slate-500">Total Earned</span>
                          <p className="text-lg font-extrabold text-slate-950 mt-0.5 tabular-nums">₹{totalEarned.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="bg-white p-3.5 rounded-2xl border border-amber-200/80 shadow-2xs">
                          <span className="text-[11px] font-semibold text-amber-800">Kharch / Advance</span>
                          <p className="text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums">₹{totalKharch.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="bg-white p-3.5 rounded-2xl border border-emerald-200/80 shadow-2xs">
                          <span className="text-[11px] font-semibold text-emerald-800">Salary Paid</span>
                          <p className="text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums">₹{totalPaid.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                          {totalDue === 0 && totalAdvRecovery > 0 ? (
                            <>
                              <span className="text-[11px] font-semibold text-amber-800">Advance Due (Recoverable)</span>
                              <p className="text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums">₹{totalAdvRecovery.toLocaleString("en-IN")}</p>
                            </>
                          ) : (
                            <>
                              <span className="text-[11px] font-semibold text-slate-500">Balance Due</span>
                              <p className="text-lg font-extrabold text-indigo-700 mt-0.5 tabular-nums">₹{totalDue.toLocaleString("en-IN")}</p>
                              {totalAdvRecovery > 0 && (
                                <p className="text-[10px] font-bold text-amber-700 mt-0.5">Advance Due: ₹{totalAdvRecovery.toLocaleString("en-IN")}</p>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}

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
                        onClick={() => setModalOpen("staff")}
                        className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        + Register Staff Member
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile App Attendance & Salary Cards */}
                      <div className="md:hidden space-y-3">
                        {staffList.map((st) => {
                          const summary = getStaffAttendanceSummary(st);
                          const todayStatus = getStaffDayStatus(st, currentDayOfMonth);
                          return (
                            <div key={st.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-extrabold text-slate-950 text-sm">{st.name}</h3>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold capitalize">
                                      {st.roleType.replace("_", " ")}
                                    </span>
                                    {isSimpleMode && st.salaryType === "theka" && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                                        {isSimpleMode ? "THEKA" : "PROJECT"}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {st.trade} • {st.siteName}
                                    {isSimpleMode && st.salaryType === "theka" && st.thekaTitle ? ` • ${st.thekaTitle}` : ""}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-xs font-extrabold text-slate-950">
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

                              {/* 3-Segment Thumb Attendance Toggle */}
                              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetStaffAttendance(
                                      st.id,
                                      todayIsoDate,
                                      todayStatus === "present" ? "unmarked" : "present"
                                    )
                                  }
                                  className={`py-2 rounded-lg transition active:scale-95 ${todayStatus === "present"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-white/60"
                                    }`}
                                >
                                  Present
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetStaffAttendance(
                                      st.id,
                                      todayIsoDate,
                                      todayStatus === "half_day" ? "unmarked" : "half_day"
                                    )
                                  }
                                  className={`py-2 rounded-lg transition active:scale-95 ${todayStatus === "half_day"
                                    ? "bg-amber-500 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-white/60"
                                    }`}
                                >
                                  Half Day
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetStaffAttendance(
                                      st.id,
                                      todayIsoDate,
                                      todayStatus === "absent" ? "unmarked" : "absent"
                                    )
                                  }
                                  className={`py-2 rounded-lg transition active:scale-95 ${todayStatus === "absent"
                                    ? "bg-red-600 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-white/60"
                                    }`}
                                >
                                  Absent
                                </button>
                              </div>

                              {/* Net Earnings & Quick Controls */}
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="min-w-0">
                                  <span className="text-[10px] font-semibold text-slate-500 block">
                                    Earned +₹{summary.earnedSalary.toLocaleString("en-IN")} · Minus -₹{(summary.pfDeduction + summary.advancePaid + summary.salaryPaid).toLocaleString("en-IN")}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    <span className={`text-sm font-extrabold ${summary.advanceRecoveryDue > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                                      {summary.advanceRecoveryDue > 0
                                        ? `Adv Left ₹${summary.advanceRecoveryDue.toLocaleString("en-IN")}`
                                        : `Left ₹${summary.balanceDue.toLocaleString("en-IN")}`}
                                    </span>
                                    {(st.overtimePay || 0) > 0 && (
                                      <span className="text-[10px] font-bold text-blue-700">+OT ₹{(st.overtimePay || 0).toLocaleString("en-IN")}</span>
                                    )}
                                    {(st.advancePaid || 0) > 0 && (
                                      <span className="text-[10px] font-bold text-amber-700">Kharch -₹{(st.advancePaid || 0).toLocaleString("en-IN")}</span>
                                    )}
                                    {(st.salaryPaid || 0) > 0 && (
                                      <span className="text-[10px] font-bold text-emerald-700">Paid -₹{(st.salaryPaid || 0).toLocaleString("en-IN")}</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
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
                                        const firstActive = tt.jobs.find((j) => j.status === "active") || tt.jobs[0];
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

                              {staffThekaOpenId === st.id && (() => {
                                const tTracker = buildStaffThekaTracker(st);
                                return (
                                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3 text-xs">
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-extrabold text-indigo-950 flex items-center gap-1.5 flex-wrap">
                                          <span>Add New Theka</span>
                                          <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">Next: {getNextThekaNo(st)}</span>
                                        </span>
                                        <span className="text-[10px] font-bold text-indigo-700">
                                          {tTracker.activeCount} Active · {tTracker.completedCount} Done
                                        </span>
                                      </div>
                                      <input
                                        type="text"
                                        placeholder="Naya Kaam (Jaise: 5 Sofe ka Theka)"
                                        value={staffThekaDescInput}
                                        onChange={(e) => setStaffThekaDescInput(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
                                      />
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                        <input
                                          type="number"
                                          min="1"
                                          placeholder="₹ Theka Amount"
                                          value={staffThekaAmtInput}
                                          onChange={(e) => setStaffThekaAmtInput(e.target.value)}
                                          className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold"
                                        />
                                        <input
                                          type="date"
                                          value={staffThekaDate}
                                          max={todayIsoDate}
                                          onChange={(e) => setStaffThekaDate(e.target.value || todayIsoDate)}
                                          className="px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const amt = Math.abs(Number(staffThekaAmtInput) || 0);
                                            if (amt <= 0) return;
                                            handleAddStaffTheka(st.id, staffThekaDescInput, amt, false, staffThekaDate);
                                            setStaffThekaDescInput("");
                                            setStaffThekaAmtInput("");
                                          }}
                                          className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                                        >
                                          + Save Theka
                                        </button>
                                      </div>
                                    </div>

                                    {tTracker.jobs.length > 0 && (
                                      <div className="pt-2 border-t border-indigo-200/80 space-y-2 max-h-64 overflow-y-auto">
                                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-900">
                                          Theka History &amp; Per-Theka Payment ({tTracker.jobs.length})
                                        </div>
                                        {tTracker.jobs.map((job) => (
                                          <div key={job.id} className="rounded-xl bg-white border border-indigo-200/80 p-2.5 space-y-1.5">
                                            <div className="flex items-start justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">{job.thekaNo}</span>
                                                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">{job.formattedDate}</span>
                                                  <b className="text-slate-950">{job.description}</b>
                                                </div>
                                                <p className="text-[10px] text-slate-600 mt-0.5">
                                                  Theka +₹{job.amount.toLocaleString("en-IN")}
                                                  {job.kharchForTheka > 0 ? ` · Kharch -₹${job.kharchForTheka.toLocaleString("en-IN")}` : ""}
                                                  {job.paidForTheka > 0 ? ` · Paid -₹${job.paidForTheka.toLocaleString("en-IN")}` : ""}
                                                </p>
                                              </div>
                                              <span className={`text-[11px] font-extrabold shrink-0 tabular-nums ${job.leftAmount < 0 ? "text-rose-700" : job.leftAmount === 0 ? "text-emerald-700" : "text-indigo-800"}`}>
                                                {job.leftAmount < 0 ? `Adv ₹${Math.abs(job.leftAmount).toLocaleString("en-IN")}` : job.leftAmount === 0 ? "Settled ✓" : `Left ₹${job.leftAmount.toLocaleString("en-IN")}`}
                                              </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setStaffThekaOpenId(null);
                                                  setStaffPayOpenId(st.id);
                                                  setStaffPayThekaId(String(job.id));
                                                  setStaffPayType(job.leftAmount > 0 ? "salary" : "kharch");
                                                  setStaffPayAmount(job.leftAmount > 0 ? String(job.leftAmount) : "");
                                                  setStaffPayDate(todayIsoDate);
                                                }}
                                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold"
                                              >
                                                + Pay / Kharch
                                              </button>
                                              {!job.isLegacy && (
                                                <>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleToggleThekaStatus(st.id, job.id)}
                                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${job.status === "completed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}
                                                  >
                                                    {job.status === "completed" ? "Completed ✓" : "Active · Mark Done"}
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleDeleteStaffTheka(st.id, job.id)}
                                                    className="p-1 text-slate-400 hover:text-red-600 ml-auto"
                                                    title="Delete Theka"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                                </>
                                              )}
                                            </div>
                                            {job.payments.length > 0 && (
                                              <div className="pt-1.5 border-t border-slate-100 space-y-1">
                                                {job.payments.map((pay) => (
                                                  <div key={pay.id} className="flex items-center justify-between gap-2 text-[10px] text-slate-700">
                                                    <span className="truncate">
                                                      <b>{pay.formattedDate}</b> · {pay.type === "kharch" ? "Kharch" : pay.type === "overtime" ? "OT" : "Pay"} ({pay.paymentMode})
                                                      {pay.note ? ` · ${pay.note}` : ""}
                                                    </span>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                      <b className={pay.type === "overtime" ? "text-blue-700" : pay.type === "kharch" ? "text-amber-700" : "text-emerald-700"}>
                                                        {pay.type === "overtime" ? "+" : "-"}₹{pay.amount.toLocaleString("en-IN")}
                                                      </b>
                                                      <span className={`text-[9px] font-bold tabular-nums ${pay.runningLeftAfter < 0 ? "text-rose-700" : pay.runningLeftAfter === 0 ? "text-emerald-700" : "text-slate-500"}`}>
                                                        {pay.runningLeftAfter < 0 ? `Adv ₹${Math.abs(pay.runningLeftAfter).toLocaleString("en-IN")}` : pay.runningLeftAfter === 0 ? "Settled" : `Left ₹${pay.runningLeftAfter.toLocaleString("en-IN")}`}
                                                      </span>
                                                      <button type="button" onClick={() => handleDeleteStaffPayment(st.id, pay.id)} className="text-slate-400 hover:text-red-600">
                                                        <Trash2 className="w-3 h-3" />
                                                      </button>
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
                              })()}
                              {staffOtOpenId === st.id && (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min="1"
                                    placeholder="₹ Overtime"
                                    value={staffOtInput}
                                    onChange={(e) => setStaffOtInput(e.target.value)}
                                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-blue-300 text-xs font-bold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const amt = Math.abs(Number(staffOtInput) || 0);
                                      if (amt > 0) handleAddStaffOvertime(st.id, amt);
                                      setStaffOtOpenId(null);
                                      setStaffOtInput("");
                                    }}
                                    className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                                  >
                                    Add OT
                                  </button>
                                  {(st.overtimePay || 0) > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleAddStaffOvertime(st.id, 0, true);
                                        setStaffOtOpenId(null);
                                      }}
                                      className="px-2.5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs"
                                    >
                                      Clear
                                    </button>
                                  )}
                                </div>
                              )}
                              {staffAdvOpenId === st.id && (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min="1"
                                    placeholder={isSimpleMode ? "₹ Kharchi Amount" : "₹ Advance Amount"}
                                    value={staffAdvInput}
                                    onChange={(e) => setStaffAdvInput(e.target.value)}
                                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-amber-300 text-xs font-bold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const amt = Math.abs(Number(staffAdvInput) || 0);
                                      if (amt > 0) handleAddStaffAdvance(st.id, amt);
                                      setStaffAdvOpenId(null);
                                      setStaffAdvInput("");
                                    }}
                                    className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                                  >
                                    Save
                                  </button>
                                  {(st.advancePaid || 0) > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleAddStaffAdvance(st.id, 0, true);
                                        setStaffAdvOpenId(null);
                                      }}
                                      className="px-2.5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs"
                                    >
                                      Clear
                                    </button>
                                  )}
                                </div>
                              )}

                              {staffPayOpenId === st.id && (
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-extrabold text-emerald-950">Pay Salary / Record Kharch</span>
                                    {summary.balanceDue > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setStaffPayType("salary");
                                          setStaffPayAmount(String(summary.balanceDue));
                                        }}
                                        className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold"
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
                                        className={`py-1.5 rounded-lg text-[11px] ${staffPayType === t ? "bg-slate-900 text-white" : "text-slate-600"}`}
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
                                      onChange={(e) => setStaffPayMode(e.target.value as "CASH" | "UPI" | "BANK")}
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
                                        className="w-full px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-indigo-950"
                                      >
                                        <option value="">General / Overall Account</option>
                                        {cardThekas.jobs.map((job) => (
                                          <option key={job.id} value={String(job.id)}>
                                            {job.thekaNo} · {job.formattedDate} · {job.description} (Left ₹{job.leftAmount.toLocaleString("en-IN")})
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
                                        const linkedTheka = staffPayThekaId ? Number(staffPayThekaId) : undefined;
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
                                  {(() => {
                                    const cardLedger = buildStaffPaymentLedger(st, summary);
                                    const cThekas = buildStaffThekaTracker(st);
                                    if (cardLedger.entries.length === 0) return null;
                                    return (
                                      <div className="pt-2 border-t border-emerald-200/70 space-y-1.5 max-h-56 overflow-y-auto">
                                        <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-900">
                                          <span>Payment History (By Theka &amp; Date)</span>
                                          <span>Minus / Left</span>
                                        </div>
                                        {cardLedger.entries.slice(0, 10).map((entry) => (
                                          <div key={entry.id} className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-emerald-100 text-[11px]">
                                            <div className="min-w-0">
                                              <div className="flex items-center gap-1 flex-wrap">
                                                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">{entry.formattedDate}</span>
                                                {entry.thekaNo ? (
                                                  <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">
                                                    {entry.thekaNo}{entry.thekaDescription ? ` · ${entry.thekaDescription}` : ""}
                                                  </span>
                                                ) : cThekas.jobs.length > 0 ? (
                                                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9px] font-bold">General</span>
                                                ) : null}
                                                <b className={entry.effectSign === "+" ? "text-blue-700" : entry.type === "kharch" ? "text-amber-700" : "text-emerald-700"}>
                                                  {entry.effectSign}₹{entry.amount.toLocaleString("en-IN")}
                                                </b>
                                                <span className="text-[10px] text-slate-500">
                                                  {entry.type === "kharch" ? "Kharch" : entry.type === "overtime" ? "OT" : "Salary"} ({entry.paymentMode})
                                                </span>
                                              </div>
                                              {entry.note && <p className="text-[10px] text-slate-500 truncate mt-0.5">{entry.note}</p>}
                                              {cThekas.jobs.length > 0 && (
                                                <div className="mt-1 flex items-center gap-1">
                                                  <span className="text-[9px] font-bold text-slate-400">For:</span>
                                                  <select
                                                    value={entry.thekaId ? String(entry.thekaId) : ""}
                                                    onChange={(e) => handleAssignPaymentTheka(st.id, entry.id, e.target.value ? Number(e.target.value) : undefined)}
                                                    className="px-1.5 py-0.5 rounded border border-indigo-200 bg-white text-[9px] font-bold text-indigo-900 max-w-[170px]"
                                                  >
                                                    <option value="">General Account</option>
                                                    {cThekas.jobs.map((job) => (
                                                      <option key={job.id} value={String(job.id)}>
                                                        {job.thekaNo} · {job.description}
                                                      </option>
                                                    ))}
                                                  </select>
                                                </div>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                              <span className={`text-[10px] font-extrabold tabular-nums ${entry.runningLeftAfter < 0 ? "text-rose-700" : "text-slate-700"}`}>
                                                {entry.runningLeftAfter < 0
                                                  ? `Adv ₹${Math.abs(entry.runningLeftAfter).toLocaleString("en-IN")}`
                                                  : `Left ₹${entry.runningLeftAfter.toLocaleString("en-IN")}`}
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteStaffPayment(st.id, entry.id)}
                                                className="p-1 text-slate-400 hover:text-red-600"
                                                title="Delete entry"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}

                              <button
                                type="button"
                                onClick={() => setSelectedStaffForPayslip(st)}
                                className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 hover:bg-emerald-100 flex items-center justify-center gap-1.5"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Open Salary Slip</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Staff Table */}
                      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                            <tr>
                              <th className="px-5 py-3.5">{isProductAcc ? "Staff / Team Name" : "Name / Gang Name"}</th>
                              <th className="px-5 py-3.5">{isProductAcc ? "Branch & Role" : "Location & Trade"}</th>
                              <th className="px-5 py-3.5">Base Pay Rate</th>
                              <th className="px-5 py-3.5">Today Present Toggle</th>
                              <th className="px-5 py-3.5">Present Days (Month)</th>
                              <th className="px-5 py-3.5">{isSimpleMode ? "Earned & Advance (Kharchi)" : "Net Earnings & Advances"}</th>
                              <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {staffList.map((st) => {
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
                                          {isSimpleMode ? "THEKA" : "PROJECT"}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-5 py-4">
                                    <div className="font-medium text-slate-800">{st.trade}</div>
                                    <div className="text-[11px] text-slate-500">{st.siteName}</div>
                                    {isSimpleMode && st.salaryType === "theka" && st.thekaTitle && (
                                      <div className="text-[10px] text-indigo-700 font-semibold mt-0.5">{st.thekaTitle}</div>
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
                                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetStaffAttendance(
                                              st.id,
                                              todayIsoDate,
                                              todayStatus === "present" ? "unmarked" : "present"
                                            )
                                          }
                                          className={`px-2 py-1 rounded-md transition ${todayStatus === "present"
                                            ? "bg-emerald-600 text-white shadow-2xs"
                                            : "text-slate-600 hover:text-slate-900"
                                            }`}
                                        >
                                          Present
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetStaffAttendance(
                                              st.id,
                                              todayIsoDate,
                                              todayStatus === "half_day" ? "unmarked" : "half_day"
                                            )
                                          }
                                          className={`px-2 py-1 rounded-md transition ${todayStatus === "half_day"
                                            ? "bg-amber-500 text-white shadow-2xs"
                                            : "text-slate-600 hover:text-slate-900"
                                            }`}
                                        >
                                          Half
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetStaffAttendance(
                                              st.id,
                                              todayIsoDate,
                                              todayStatus === "absent" ? "unmarked" : "absent"
                                            )
                                          }
                                          className={`px-2 py-1 rounded-md transition ${todayStatus === "absent"
                                            ? "bg-red-600 text-white shadow-2xs"
                                            : "text-slate-600 hover:text-slate-900"
                                            }`}
                                        >
                                          Absent
                                        </button>
                                      </div>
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
                                    <div className={`font-extrabold text-sm ${summary.advanceRecoveryDue > 0 ? "text-amber-700" : "text-slate-950"}`}>
                                      ₹{(summary.advanceRecoveryDue > 0 ? summary.advanceRecoveryDue : summary.balanceDue).toLocaleString("en-IN")}
                                      <span className={`text-[10px] font-semibold ml-1 ${summary.advanceRecoveryDue > 0 ? "text-amber-700" : "text-emerald-700"}`}>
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
                                      <div className="mt-1.5 flex items-center gap-1">
                                        <input
                                          type="number"
                                          min="1"
                                          placeholder="₹ OT"
                                          value={staffOtInput}
                                          onChange={(e) => setStaffOtInput(e.target.value)}
                                          className="w-20 px-2 py-1 rounded-lg border border-blue-300 text-[11px] font-bold"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const amt = Math.abs(Number(staffOtInput) || 0);
                                            if (amt > 0) handleAddStaffOvertime(st.id, amt);
                                            setStaffOtOpenId(null);
                                            setStaffOtInput("");
                                          }}
                                          className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold"
                                        >
                                          +OT
                                        </button>
                                        {(st.overtimePay || 0) > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              handleAddStaffOvertime(st.id, 0, true);
                                              setStaffOtOpenId(null);
                                            }}
                                            className="px-1.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[10px]"
                                          >
                                            Clear
                                          </button>
                                        )}
                                      </div>
                                    )}
                                    {/* Desktop Theka panel renders in expanded row below */}
                                    {staffAdvOpenId === st.id && (
                                      <div className="mt-1.5 flex items-center gap-1">
                                        <input
                                          type="number"
                                          min="1"
                                          placeholder="₹ Adv"
                                          value={staffAdvInput}
                                          onChange={(e) => setStaffAdvInput(e.target.value)}
                                          className="w-20 px-2 py-1 rounded-lg border border-amber-300 text-[11px] font-bold"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const amt = Math.abs(Number(staffAdvInput) || 0);
                                            if (amt > 0) handleAddStaffAdvance(st.id, amt);
                                            setStaffAdvOpenId(null);
                                            setStaffAdvInput("");
                                          }}
                                          className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold"
                                        >
                                          Save
                                        </button>
                                        {(st.advancePaid || 0) > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              handleAddStaffAdvance(st.id, 0, true);
                                              setStaffAdvOpenId(null);
                                            }}
                                            className="px-1.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[10px]"
                                          >
                                            Clear
                                          </button>
                                        )}
                                      </div>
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
                                          setStaffAdvInput("");
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold border border-amber-200 hover:bg-amber-100 transition shadow-2xs"
                                      >
                                        <span>{isSimpleMode ? "+ Kharchi" : "+ Advance"}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setQuickPayStaffId(String(st.id));
                                          setQuickPayDate(todayIsoDate);
                                          setShowQuickStaffPay(true);
                                          mainScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                                      >
                                        <Wallet className="w-3 h-3" />
                                        <span>Pay</span>
                                      </button>
                                      <button
                                        onClick={() => setSelectedStaffForPayslip(st)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>Payslip</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                                {isSimpleMode && staffThekaOpenId === st.id && (() => {
                                  const dTracker = buildStaffThekaTracker(st);
                                  return (
                                    <tr className="bg-indigo-50/40">
                                      <td colSpan={7} className="px-5 py-4 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div>
                                            <h4 className="font-extrabold text-indigo-950 text-xs flex items-center gap-1.5 flex-wrap">
                                              <span>{st.name} — Add New Theka &amp; Job History</span>
                                              <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[10px] font-mono font-bold">Next: {getNextThekaNo(st)}</span>
                                            </h4>
                                            <p className="text-[11px] text-indigo-800/80">Same worker par naya Theka add karein aur har Theka ka payment/kharch alag track karein.</p>
                                          </div>
                                          <span className="text-[11px] font-bold text-indigo-800">
                                            {dTracker.activeCount} Active · {dTracker.completedCount} Completed · Total ₹{dTracker.totalThekaAmount.toLocaleString("en-IN")}
                                          </span>
                                        </div>
                                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-2">
                                          <input
                                            type="text"
                                            placeholder="Kaam (Jaise: 5 Sofe ka Theka)"
                                            value={staffThekaDescInput}
                                            onChange={(e) => setStaffThekaDescInput(e.target.value)}
                                            className="lg:col-span-2 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
                                          />
                                          <input
                                            type="number"
                                            min="1"
                                            placeholder="₹ Theka Amount"
                                            value={staffThekaAmtInput}
                                            onChange={(e) => setStaffThekaAmtInput(e.target.value)}
                                            className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold"
                                          />
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="date"
                                              value={staffThekaDate}
                                              max={todayIsoDate}
                                              onChange={(e) => setStaffThekaDate(e.target.value || todayIsoDate)}
                                              className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const amt = Math.abs(Number(staffThekaAmtInput) || 0);
                                                if (amt <= 0) return;
                                                handleAddStaffTheka(st.id, staffThekaDescInput, amt, false, staffThekaDate);
                                                setStaffThekaDescInput("");
                                                setStaffThekaAmtInput("");
                                              }}
                                              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shrink-0"
                                            >
                                              + Add Theka
                                            </button>
                                          </div>
                                        </div>
                                        {dTracker.jobs.length > 0 && (
                                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                                            {dTracker.jobs.map((job) => (
                                              <div key={job.id} className="rounded-xl bg-white border border-indigo-200 p-3 space-y-2">
                                                <div className="flex items-start justify-between gap-2">
                                                  <div>
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                      <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[10px] font-mono font-bold">{job.thekaNo}</span>
                                                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">{job.formattedDate}</span>
                                                      <span className="font-extrabold text-slate-950">{job.description}</span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                                      Theka +₹{job.amount.toLocaleString("en-IN")}
                                                      {job.kharchForTheka > 0 ? ` · Kharch -₹${job.kharchForTheka.toLocaleString("en-IN")}` : ""}
                                                      {job.paidForTheka > 0 ? ` · Paid -₹${job.paidForTheka.toLocaleString("en-IN")}` : ""}
                                                    </p>
                                                  </div>
                                                  <span className={`text-xs font-extrabold tabular-nums ${job.leftAmount < 0 ? "text-rose-700" : job.leftAmount === 0 ? "text-emerald-700" : "text-indigo-800"}`}>
                                                    {job.leftAmount < 0 ? `Adv ₹${Math.abs(job.leftAmount).toLocaleString("en-IN")}` : job.leftAmount === 0 ? "Settled ✓" : `Left ₹${job.leftAmount.toLocaleString("en-IN")}`}
                                                  </span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setQuickPayStaffId(String(st.id));
                                                      setQuickPayThekaId(String(job.id));
                                                      setQuickPayType(job.leftAmount > 0 ? "salary" : "kharch");
                                                      setQuickPayAmount(job.leftAmount > 0 ? String(job.leftAmount) : "");
                                                      setQuickPayDate(todayIsoDate);
                                                      setShowQuickStaffPay(true);
                                                      mainScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                                                    }}
                                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                                  >
                                                    + Pay / Kharch This Theka
                                                  </button>
                                                  {!job.isLegacy && (
                                                    <>
                                                      <button
                                                        type="button"
                                                        onClick={() => handleToggleThekaStatus(st.id, job.id)}
                                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${job.status === "completed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}
                                                      >
                                                        {job.status === "completed" ? "Completed ✓" : "Mark Completed"}
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => handleDeleteStaffTheka(st.id, job.id)}
                                                        className="p-1 text-slate-400 hover:text-red-600 ml-auto"
                                                        title="Delete Theka"
                                                      >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                    </>
                                                  )}
                                                </div>
                                                {job.payments.length > 0 && (
                                                  <div className="pt-1.5 border-t border-slate-100 space-y-1">
                                                    {job.payments.map((pay) => (
                                                      <div key={pay.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-700">
                                                        <span>
                                                          <b>{pay.formattedDate}</b> · {pay.type === "kharch" ? "Kharch" : pay.type === "overtime" ? "OT" : "Salary"} ({pay.paymentMode})
                                                          {pay.note ? ` · ${pay.note}` : ""}
                                                        </span>
                                                        <div className="flex items-center gap-1.5">
                                                          <b className={pay.type === "overtime" ? "text-blue-700" : pay.type === "kharch" ? "text-amber-700" : "text-emerald-700"}>
                                                            {pay.type === "overtime" ? "+" : "-"}₹{pay.amount.toLocaleString("en-IN")}
                                                          </b>
                                                          <span className={`text-[10px] font-bold tabular-nums ${pay.runningLeftAfter < 0 ? "text-rose-700" : pay.runningLeftAfter === 0 ? "text-emerald-700" : "text-slate-500"}`}>
                                                            {pay.runningLeftAfter < 0 ? `Adv ₹${Math.abs(pay.runningLeftAfter).toLocaleString("en-IN")}` : pay.runningLeftAfter === 0 ? "Settled" : `Left ₹${pay.runningLeftAfter.toLocaleString("en-IN")}`}
                                                          </span>
                                                          <button type="button" onClick={() => handleDeleteStaffPayment(st.id, pay.id)} className="text-slate-400 hover:text-red-600">
                                                            <Trash2 className="w-3 h-3" />
                                                          </button>
                                                        </div>
                                                      </div>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })()}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Monthly Attendance Calendar & Present-Basis Salary Breakdown */}
                      {(() => {
                        const activeStaff =
                          staffList.find((s) => s.id === selectedCalendarStaffId) || staffList[0];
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
                                {staffList.map((s) => (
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
                                <span className="text-slate-300 font-semibold">
                                  {calSummary.advanceRecoveryDue > 0 ? "Adv Left (Recoverable)" : "Balance Left"}
                                </span>
                                <p className={`text-lg font-extrabold mt-0.5 ${calSummary.advanceRecoveryDue > 0 ? "text-amber-300" : "text-emerald-400"}`}>
                                  ₹{(calSummary.advanceRecoveryDue > 0 ? calSummary.advanceRecoveryDue : calSummary.balanceDue).toLocaleString("en-IN")}
                                </p>
                                <p className="text-[10px] text-slate-300 mt-0.5">
                                  Earned ₹{calSummary.earnedSalary.toLocaleString("en-IN")} − Minus ₹{(calSummary.pfDeduction + calSummary.advancePaid + calSummary.salaryPaid).toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>

                            <div>
                              <div className="grid grid-cols-7 gap-1 sm:gap-2 pt-2">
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
                                      className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 sm:gap-1 ${status === "present"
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
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              );
            })()}

            {/* 5. SALES, CUSTOMER ORDERS & POS + LENA HAI (UDHAR) */}
            {activeView === "sales" && !isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
              <MidServiceSalesView
                data={branchScopedData}
                userRole={userRole}
                activeSiteName={activeLocationLabel}
                onClearSiteFilter={clearActiveLocationFilter}
                totalSalesInr={totalSalesInr}
                totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                exportSalesCSV={exportSalesCSV}
                setModalOpen={setModalOpen}
                onPrefillNewSale={({ clientName, siteId }) => {
                  setSaleForm((prev) => ({
                    ...prev,
                    ...(clientName ? { clientName } : {}),
                    ...(siteId ? { siteId } : {}),
                  }));
                  setModalOpen("sale");
                }}
                onPrefillCustomerPayment={(cust) => {
                  setSelectedCustomerForPay(cust.name ? cust : null);
                  setModalOpen("customer_payment");
                }}
                handleMarkSalePaid={handleMarkSalePaid}
                handleReleaseRetention={handleReleaseRetention}
                handleDeleteSale={handleDeleteSale}
                setSelectedInvoiceForBill={setSelectedInvoiceForBill}
                handleConvertQuotation={handleConvertQuotation}
                showToast={showToast}
              />
            )}

            {activeView === "sales" && (isSimpleMode || data.businessProfile?.accountType === "product_based") && (
              <SalesOrdersView
                data={branchScopedData}
                isSimpleMode={isSimpleMode}
                isProductBased={data.businessProfile?.accountType === "product_based"}
                salesTab={salesTab}
                setSalesTab={setSalesTab}
                setModalOpen={setModalOpen}
                totalSalesInr={totalSalesInr}
                totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                exportSalesCSV={exportSalesCSV}
                handleMarkSalePaid={handleMarkSalePaid}
                handleReleaseRetention={handleReleaseRetention}
                setSelectedInvoiceForBill={setSelectedInvoiceForBill}
                setSelectedShopBillForPrint={setSelectedShopBillForPrint}
                handleAdvanceOrderStatus={handleAdvanceOrderStatus}
                handleMarkOrderPaid={handleMarkOrderPaid}
                handleConvertOrderToSale={handleConvertOrderToSale}
                handleConvertQuotation={handleConvertQuotation}
                handleMarkShopSalePaid={handleMarkShopSalePaid}
                handleDeleteSale={handleDeleteSale}
                handleDeleteShopSale={handleDeleteShopSale}
                onOpenEditBill={(bill) => setSelectedBillForEdit(bill)}
                userRole={userRole}
                onOpenReceiveCustomerPayment={(cust) => {
                  setSelectedCustomerForPay(cust.name ? cust : null);
                  setModalOpen("customer_payment");
                }}
                activeBranchLabel={activeLocationLabel}
                onClearBranchFilter={clearActiveLocationFilter}
                showToast={showToast}
              />
            )}

            {/* 6. PURCHASES & SUPPLIER DENA HAI */}
            {activeView === "purchases" && !isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
              <MidServicePurchasesView
                data={data}
                scopedPurchases={branchScopedData.purchases}
                userRole={userRole}
                activeSiteName={activeLocationLabel}
                onClearSiteFilter={clearActiveLocationFilter}
                totalPurchasesInr={totalPurchasesInr}
                totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                exportPurchasesCSV={exportPurchasesCSV}
                setModalOpen={setModalOpen}
                onPrefillNewPurchase={({ vendorName, vendorGstin, siteId }) => {
                  setPurchaseForm((prev) => ({
                    ...prev,
                    poNumber:
                      prev.poNumber ||
                      `PO-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
                    ...(vendorName ? { vendorName } : {}),
                    ...(vendorGstin ? { vendorGstin } : {}),
                    ...(siteId ? { siteId } : {}),
                  }));
                  setModalOpen("purchase");
                }}
                onOpenPaySupplier={(poId) => {
                  setSelectedPoForPayId(poId);
                  setModalOpen("supplier_payment");
                }}
                onPrefillGrnFromPo={(po) => {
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
                handleUpdatePurchaseDelivery={handleUpdatePurchaseDelivery}
                handleMarkPurchasePaid={handleMarkPurchasePaid}
                handleDeletePurchase={handleDeletePurchase}
                setSelectedPoForBill={setSelectedPoForBill}
                showToast={showToast}
              />
            )}

            {activeView === "purchases" && (isSimpleMode || data.businessProfile?.accountType === "product_based") && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                      {isSimpleMode ? "Purchases & Supplier Payables (Maal Kharid / Dena Hai)" : "Purchases & Vendor Purchase Orders"}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      {isSimpleMode
                        ? "Track supplier purchases, inward delivery status, and pending supplier payments (Dena Hai)."
                        : data.businessProfile?.accountType === "product_based"
                          ? "Create supplier purchase orders to restock your shops, godowns, and wholesale inventory."
                          : "Manage material procurement, vendor GSTIN, and on-site delivery tracking."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={exportPurchasesCSV}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>Export CSV</span>
                    </button>
                    {totalCreditorsPayablesInr > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPoForPayId(null);
                          setModalOpen("supplier_payment");
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
                      >
                        <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isSimpleMode ? "Pay Supplier (Jama)" : "Record Part Payment"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalOpen("stock_return")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                      <span>{isSimpleMode ? "Return (Wapsi)" : "Supplier Return"}</span>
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

                {/* Supplier Payables Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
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
                    <span className="text-[11px] font-semibold text-red-900">
                      {isSimpleMode ? "Pending Payable (Dena Hai)" : "Pending Payable"}
                    </span>
                    <p className="text-base sm:text-xl font-extrabold text-red-700 mt-0.5 truncate">
                      ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {branchScopedData.purchases.length === 0 ? (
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
                  <>
                    {/* Mobile Purchase Order Cards */}
                    <div className="md:hidden space-y-3">
                      {branchScopedData.purchases.map((po) => {
                        const matchedGrn = (data.goodsReceiptNotes || []).find(
                          (g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase()
                        );
                        return (
                          <div key={po.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono font-bold text-slate-900 text-xs">{po.poNumber}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${po.deliveryStatus === "delivered"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : po.deliveryStatus === "in_transit"
                                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                                        : "bg-blue-50 text-blue-700 border border-blue-200"
                                      }`}
                                  >
                                    {po.deliveryStatus.replace("_", " ")}
                                  </span>
                                </div>
                                <h4 className="font-extrabold text-slate-950 text-sm mt-1 truncate">{po.vendorName}</h4>
                                <p className="text-[11px] text-slate-500">{po.siteName}</p>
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
                            <p className="text-[11px] text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                              {po.itemsSummary}
                            </p>
                            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                              {po.deliveryStatus === "ordered" && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePurchaseDelivery(po.id, "in_transit")}
                                  className="px-2.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200"
                                >
                                  In Transit
                                </button>
                              )}
                              {po.deliveryStatus !== "delivered" && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePurchaseDelivery(po.id, "delivered")}
                                  className="px-2.5 py-2 rounded-xl bg-blue-600 text-white"
                                >
                                  Mark Delivered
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
                                    {isSimpleMode ? "Part Pay" : "Pay Installment"}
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
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {/* Desktop Purchases Table */}
                    <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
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
                          {branchScopedData.purchases.map((po) => {
                            const matchedGrn = (data.goodsReceiptNotes || []).find(
                              (g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase()
                            );
                            return (
                              <tr key={po.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-5 py-4 font-mono font-bold text-slate-900">{po.poNumber}</td>
                                <td className="px-5 py-4 font-bold text-slate-950">{po.vendorName}</td>
                                <td className="px-5 py-4 text-slate-600">{po.itemsSummary}</td>
                                <td className="px-5 py-4">{po.siteName}</td>
                                <td className="px-5 py-4">
                                  <div className="font-extrabold text-slate-950">
                                    ₹{po.totalAmount.toLocaleString("en-IN")}
                                  </div>
                                  {po.paymentStatus !== "paid" && (po.paidAmount || 0) > 0 && (
                                    <div className="text-[10px] font-semibold text-amber-700 mt-0.5">
                                      Paid ₹{(po.paidAmount || 0).toLocaleString("en-IN")} • Due ₹
                                      {Math.max(0, po.totalAmount - (po.paidAmount || 0)).toLocaleString("en-IN")}
                                    </div>
                                  )}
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
                                  {!isSimpleMode && (
                                    <div className="mt-1">
                                      {matchedGrn ? (
                                        <span
                                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${matchedGrn.qcStatus === "passed"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-red-50 text-red-700 border-red-200"
                                            }`}
                                        >
                                          3-Way QC {matchedGrn.qcStatus} ({matchedGrn.grnNo})
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-semibold text-slate-400">
                                          Awaiting GRN QC
                                        </span>
                                      )}
                                    </div>
                                  )}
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
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold hover:bg-indigo-100 transition shadow-2xs"
                                      >
                                        <ClipboardCheck className="w-3 h-3" />
                                        <span>Log GRN</span>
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
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold hover:bg-amber-100 transition shadow-2xs"
                                        >
                                          <span>{isSimpleMode ? "Part Pay" : "Pay Installment"}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleMarkPurchasePaid(po.id)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                                        >
                                          <CheckCircle2 className="w-3 h-3" />
                                          <span>Mark Paid</span>
                                        </button>
                                      </>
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
                          <div key={ret.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-slate-700 mr-2">{ret.returnNumber}</span>
                              <span className="font-bold text-slate-900">{ret.partyName}</span>
                              <span className="text-slate-500 ml-2">
                                • -{ret.quantity} {ret.unit} {ret.itemName} ({ret.reason})
                              </span>
                            </div>
                            <span className="font-bold text-amber-700">
                              Adjustment ₹{ret.refundAmount.toLocaleString("en-IN")} • {ret.date}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 7. REPORTS & P&L FINANCIAL STATEMENT / SIMPLE HISAB */}
            {activeView === "reports" && (!isSimpleMode && data.businessProfile?.accountType !== "product_based" ? (
              <MidServiceReportsView
                data={branchScopedData}
                activeSiteName={activeLocationLabel}
                onClearSiteFilter={clearActiveLocationFilter}
                selectedSiteFilter={selectedSiteFilter}
                totalSalesInr={totalSalesInr}
                totalSalesBaseInr={totalSalesBaseInr}
                totalSalesGstInr={totalSalesGstInr}
                totalPurchasesInr={totalPurchasesInr}
                estimatedInputTaxGstInr={estimatedInputTaxGstInr}
                netGstPayableInr={netGstPayableInr}
                totalExpensesInr={totalExpensesInr}
                totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                totalTdsDeductedInr={totalTdsDeductedInr}
                getSiteFinancials={getSiteFinancials}
                exportSalesCSV={exportSalesCSV}
                exportPurchasesCSV={exportPurchasesCSV}
                exportExpensesCSV={exportExpensesCSV}
                exportGstr1CSV={exportGstr1CSV}
                exportPnLCSV={exportPnLCSV}
                exportDayBookCSV={exportDayBookCSV}
                setModalOpen={setModalOpen}
                setActiveView={setActiveView}
                handleDeleteExpense={handleDeleteExpense}
                tdsForm={tdsForm}
                setTdsForm={setTdsForm}
                showTdsAddForm={showTdsAddForm}
                setShowTdsAddForm={setShowTdsAddForm}
                handleCreateTdsRecord={handleCreateTdsRecord}
                handleMarkTdsDeposited={handleMarkTdsDeposited}
                voucherForm={voucherForm}
                setVoucherForm={setVoucherForm}
                showVoucherAddForm={showVoucherAddForm}
                setShowVoucherAddForm={setShowVoucherAddForm}
                handleCreateVoucher={handleCreateVoucher}
                showToast={showToast}
              />
            ) : (
              <SimpleAndProductReportsView
                data={branchScopedData}
                rawData={data}
                isSimpleMode={isSimpleMode}
                activeSiteName={activeLocationLabel}
                onClearSiteFilter={clearActiveLocationFilter}
                selectedSiteFilter={selectedSiteFilter}
                totalSalesInr={totalSalesInr}
                totalSalesBaseInr={totalSalesBaseInr}
                totalSalesGstInr={totalSalesGstInr}
                totalPurchasesInr={totalPurchasesInr}
                estimatedInputTaxGstInr={estimatedInputTaxGstInr}
                netGstPayableInr={netGstPayableInr}
                totalExpensesInr={totalExpensesInr}
                totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
                totalCreditorsPayablesInr={totalCreditorsPayablesInr}
                totalTdsDeductedInr={totalTdsDeductedInr}
                getSiteFinancials={getSiteFinancials}
                exportSalesCSV={exportSalesCSV}
                exportPurchasesCSV={exportPurchasesCSV}
                exportExpensesCSV={exportExpensesCSV}
                exportGstr1CSV={exportGstr1CSV}
                exportPnLCSV={exportPnLCSV}
                exportDayBookCSV={exportDayBookCSV}
                setModalOpen={setModalOpen}
                setActiveView={setActiveView}
                handleDeleteExpense={handleDeleteExpense}
                tdsForm={tdsForm}
                setTdsForm={setTdsForm}
                showTdsAddForm={showTdsAddForm}
                setShowTdsAddForm={setShowTdsAddForm}
                handleCreateTdsRecord={handleCreateTdsRecord}
                handleMarkTdsDeposited={handleMarkTdsDeposited}
                voucherForm={voucherForm}
                setVoucherForm={setVoucherForm}
                showVoucherAddForm={showVoucherAddForm}
                setShowVoucherAddForm={setShowVoucherAddForm}
                handleCreateVoucher={handleCreateVoucher}
                showToast={showToast}
              />
            ))}

            {/* 8. VENDORS DIRECTORY */}
            {activeView === "vendors" && !isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
              <MidServiceSuppliersView
                data={data}
                userRole={userRole}
                setModalOpen={setModalOpen}
                onPrefillNewPurchase={({ vendorName, vendorGstin }) => {
                  setPurchaseForm((prev) => ({
                    ...prev,
                    poNumber:
                      prev.poNumber ||
                      `PO-${new Date().toISOString().slice(0, 7).replace("-", "")}-${Math.floor(100 + Math.random() * 900)}`,
                    ...(vendorName ? { vendorName } : {}),
                    ...(vendorGstin ? { vendorGstin } : {}),
                  }));
                  setModalOpen("purchase");
                }}
                onOpenPaySupplier={(poId) => {
                  setSelectedPoForPayId(poId);
                  setModalOpen("supplier_payment");
                }}
                onPrefillAddSubcontractor={() => {
                  setStaffForm((prev) => ({
                    ...prev,
                    roleType: "contractor_team",
                    trade: "Civil / MEP Subcontractor",
                  }));
                  setModalOpen("staff");
                }}
                onPrefillIssueToContractor={(contractorName) => {
                  setIssueForm((prev) => ({
                    ...prev,
                    contractorOrGang: contractorName,
                    quantity: "",
                  }));
                  setModalOpen("issue");
                }}
                handleUpdateVendor={handleUpdateVendor}
                handleDeleteVendor={handleDeleteVendor}
                showToast={showToast}
              />
            )}

            {activeView === "vendors" && (isSimpleMode || data.businessProfile?.accountType === "product_based") && (() => {
              const isProductAcc = data.businessProfile?.accountType === "product_based";
              return (
                <div className="space-y-6 max-w-7xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-slate-950">
                        {isProductAcc
                          ? isSimpleMode
                            ? "Suppliers & Wholesalers (Maal Dene Wale)"
                            : "Suppliers, Wholesalers & Distributors"
                          : "Vendors & Subcontractors"}
                      </h1>
                      <p className="text-xs text-slate-500 mt-1">
                        {isProductAcc
                          ? "Verified distributors, factories, and wholesalers for stock restocking & purchase orders."
                          : "Verified suppliers for steel, RMC, cement, aggregates, and machinery."}
                      </p>
                    </div>
                    <button
                      onClick={() => setModalOpen("vendor")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isProductAcc ? "Add New Supplier" : "Add New Vendor"}</span>
                    </button>
                  </div>

                  {data.vendors.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                      <Store className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                      <h3 className="font-bold text-slate-900 text-base">
                        {isProductAcc ? "No Suppliers Registered" : "No Vendors Registered"}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        {isProductAcc
                          ? "Add your wholesale suppliers, factories, and distributors to place quick repeat purchase orders."
                          : "Add your cement mills, steel traders, and RMC plant suppliers to manage procurement."}
                      </p>
                      <button
                        onClick={() => setModalOpen("vendor")}
                        className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        {isProductAcc ? "+ Register Supplier" : "+ Register Vendor"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                      {data.vendors.map((v) => {
                        const digits = v.phone.replace(/\D/g, "");
                        const waDigits = digits.length === 10 ? `91${digits}` : digits;
                        const waMsg = encodeURIComponent(
                          `Namaste ${v.contactPerson || v.name},\nPlease share rate & availability for a new restock order from ${data.businessProfile?.companyName || "our store"}.`
                        );
                        return (
                          <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-bold text-slate-950 text-base">{v.name}</h3>
                                <span className="text-xs font-bold text-amber-700 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 shrink-0">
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
                            {waDigits && (
                              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs font-bold">
                                <a
                                  href={`tel:${waDigits}`}
                                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1.5"
                                >
                                  <Phone className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Call</span>
                                </a>
                                <a
                                  href={`https://wa.me/${waDigits}?text=${waMsg}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center gap-1.5"
                                >
                                  <Smartphone className="w-3.5 h-3.5" />
                                  <span>WhatsApp Reorder</span>
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
            }

            {/* 9. TENDERS & EMD BIDS */}
            {activeView === "tenders" && !isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
              <MidServiceTendersView
                data={data}
                userRole={userRole}
                setModalOpen={setModalOpen}
                onPrefillQuoteFromTender={(tender) => {
                  setModalOpen("quotation");
                  showToast(`Prepare bid quote for ${tender.tenderNumber} (${tender.authority})`);
                }}
                onPrefillBillFromTender={({ clientName, siteId, workDesc }) => {
                  setSaleForm((prev) => ({
                    ...prev,
                    ...(clientName ? { clientName } : {}),
                    ...(siteId ? { siteId } : {}),
                    ...(workDesc ? { invoiceNumber: "" } : {}),
                  }));
                  setModalOpen("sale");
                }}
                onOpenCustomerPayment={(cust) => {
                  setSelectedCustomerForPay(cust.name ? cust : null);
                  setModalOpen("customer_payment");
                }}
                setSelectedInvoiceForBill={setSelectedInvoiceForBill}
                handleUpdateTenderStatus={handleUpdateTenderStatus}
                handleUpdateTender={handleUpdateTender}
                handleConvertTenderToSite={handleConvertTenderToSite}
                handleDeleteTender={handleDeleteTender}
                showToast={showToast}
              />
            )}

            {
              activeView === "tenders" && (isSimpleMode || data.businessProfile?.accountType === "product_based") && (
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
                            <div className="flex items-center gap-1.5 shrink-0">
                              <ModernSelect
                                value={tender.status}
                                onChange={(e) =>
                                  handleUpdateTenderStatus(
                                    tender.id,
                                    e.target.value as MockState["tenders"][number]["status"]
                                  )
                                }
                                searchable={false}
                                containerClassName="w-auto"
                                className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200 capitalize"
                              >
                                <option value="draft">Draft</option>
                                <option value="submitted">Submitted</option>
                                <option value="technical_eval">Tech Eval</option>
                                <option value="awarded">Awarded</option>
                                <option value="rejected">Rejected</option>
                              </ModernSelect>
                              {userRole === "owner" && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTender(tender.id, tender.title)}
                                  title="Delete tender"
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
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

                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                            <span>Submission Deadline: <b>{tender.deadline}</b></span>
                            <button
                              type="button"
                              onClick={() => handleConvertTenderToSite(tender)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition"
                            >
                              + Convert to Active Site
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            }

            {/* 10. DAILY PROGRESS REPORTS (DPR) */}
            {activeView === "dpr" && (!isSimpleMode && data.businessProfile?.accountType !== "product_based" ? (
              <MidServiceDprView
                data={data}
                userRole={userRole}
                todayIsoDate={todayIsoDate}
                currentDayOfMonth={currentDayOfMonth}
                activeSite={activeServiceSite}
                onClearSiteFilter={clearActiveLocationFilter}
                getStaffDayStatus={getStaffDayStatus}
                onOpenDprModal={handleOpenDprModal}
                handleApproveDpr={handleApproveDpr}
                handleUpdateDpr={handleUpdateDpr}
                handleDeleteDpr={handleDeleteDpr}
                handleUpdateSiteProgress={handleUpdateSiteProgress}
                onConvertBlockerToSnag={handleConvertDprBlockerToSnag}
                setActiveView={setActiveView}
                showToast={showToast}
              />
            ) : (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-950">Daily Progress Reports (DPR)</h1>
                    <p className="text-xs text-slate-500 mt-1">Verified daily logs submitted by Site Engineers and confirmed by the Owner.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeServiceSite && (
                      <button
                        type="button"
                        onClick={clearActiveLocationFilter}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition"
                      >
                        <span>Site: {activeServiceSite.name}</span>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenDprModal()}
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

                {!isSimpleMode && (() => {
                  const missingToday = data.sites.filter(
                    (s) =>
                      s.status === "in_progress" &&
                      !data.dailyReports.some(
                        (r) => (r.siteId === s.id || r.siteName === s.name) && r.date === todayIsoDate
                      )
                  );
                  if (missingToday.length === 0) return null;
                  return (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-amber-950">
                          Sites Pending Today&apos;s DPR ({todayIsoDate})
                        </p>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          Click any site below to pre-fill active attendance &amp; submit daily progress
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {missingToday.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleOpenDprModal(s.id)}
                            className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-950 font-bold hover:bg-amber-100 transition"
                          >
                            + {s.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {branchScopedData.dailyReports.length === 0 ? (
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
                    {branchScopedData.dailyReports.map((report) => (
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

                        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                          <span>Logged By: <b>{report.engineerName}</b> • Verified</span>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(
                              `🏗️ *Daily Site Progress Update (${report.siteName})*\n` +
                              `• Date: ${report.date} (${report.weather})\n` +
                              `• Workers Present: ${report.laborCount}\n` +
                              `• Work Done: ${report.workCompleted}\n` +
                              (report.machineryActive && report.machineryActive !== "None"
                                ? `• Tools / Machinery: ${report.machineryActive}\n`
                                : "") +
                              (report.blockers ? `• Note / Blocker: ${report.blockers}` : "")
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold hover:bg-emerald-100 transition"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>WhatsApp Client Update</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* 11. OWNER APPROVAL QUEUE */}
            {
              activeView === "approvals" && (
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
              )
            }

            {/* 11B. TEAM LOGINS & ROLE ACCESS (OWNER ONLY) */}
            {activeView === "team_logins" && (
              <TeamLoginsView
                userRole={userRole}
                currentUser={currentUser}
                data={data}
                setModalOpen={setModalOpen}
                onPrefillLoginForStaff={(st) => {
                  const slug = st.name
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, ".")
                    .replace(/(^\.|\.$)/g, "");
                  setUserForm({
                    name: st.name,
                    username: st.email || (slug ? `${slug}@dammerz.in` : ""),
                    password: `Dmr@${Math.floor(1000 + Math.random() * 9000)}`,
                    role: st.trade.toLowerCase().includes("manager")
                      ? "project_manager"
                      : st.trade.toLowerCase().includes("engineer")
                        ? "site_engineer"
                        : "supervisor",
                    assignedSite: st.siteName || "",
                    phone: st.phone || "",
                  });
                  setModalOpen("user_login");
                }}
                handleUpdateStaffOnboarding={handleUpdateStaffOnboarding}
                handleUpdateUserAccount={handleUpdateUserAccount}
                handleToggleUserStatus={handleToggleUserStatus}
                handleDeleteUser={handleDeleteUser}
                showToast={showToast}
              />
            )}

            {/* 12. SITE STAFF AI CHATBOT */}
            {activeView === "ai_chat" && (
              <SiteAiChatView
                data={data}
                currentUser={currentUser}
                userRole={userRole}
                chatSiteId={chatSiteId}
                setChatSiteId={setChatSiteId}
                chatMessages={chatMessages}
                isAiChatLoading={isAiChatLoading}
                chatInput={chatInput}
                setChatInput={setChatInput}
                isListeningSpeech={isListeningSpeech}
                setIsListeningSpeech={setIsListeningSpeech}
                setIsVoiceModalOpen={setIsVoiceModalOpen}
                handleApprovalAction={handleApprovalAction}
                handleSendChatMessage={handleSendChatMessage}
              />
            )}

            {/* 13. WHATSAPP AI AGENT & OWNER SETUP */}
            {activeView === "whatsapp" && (
              <WhatsAppAgentView
                data={data}
                userRole={userRole}
                workspaceId={workspaceId}
                whatsappSyncToPhone={whatsappSyncToPhone}
                setWhatsappSyncToPhone={setWhatsappSyncToPhone}
                whatsappOwnerPhone={whatsappOwnerPhone}
                setWhatsappOwnerPhone={setWhatsappOwnerPhone}
                whatsappPhoneEdited={whatsappPhoneEdited}
                setWhatsappPhoneEdited={setWhatsappPhoneEdited}
                whatsappSaving={whatsappSaving}
                setWhatsappSaving={setWhatsappSaving}
                whatsappSetupFeedback={whatsappSetupFeedback}
                setWhatsappSetupFeedback={setWhatsappSetupFeedback}
                whatsappGateway={whatsappGateway}
                whatsappLogs={whatsappLogs}
                setWhatsappLogs={setWhatsappLogs}
                whatsappInput={whatsappInput}
                setWhatsappInput={setWhatsappInput}
                isWhatsappAgentLoading={isWhatsappAgentLoading}
                handleSendWhatsApp={handleSendWhatsApp}
                totalSalesInr={totalSalesInr}
                pendingApprovalsCount={pendingApprovalsCount}
                updateStateAndPersist={updateStateAndPersist}
                triggerMotionConfirm={triggerMotionConfirm}
                showToast={showToast}
              />
            )}

            {/* 14. AI MULTI-AGENT WORKSPACE */}
            {activeView === "ai_agents" && (
              <AiGrowthAgentsView
                agentTab={agentTab}
                setAgentTab={setAgentTab}
                researchKeyword={researchKeyword}
                setResearchKeyword={setResearchKeyword}
                researchCity={researchCity}
                setResearchCity={setResearchCity}
                includeIndiaMart={includeIndiaMart}
                setIncludeIndiaMart={setIncludeIndiaMart}
                isResearchLoading={isResearchLoading}
                handleRunMarketResearch={handleRunMarketResearch}
                researchDossier={researchDossier}
                callLeadName={callLeadName}
                setCallLeadName={setCallLeadName}
                callLeadPhone={callLeadPhone}
                setCallLeadPhone={setCallLeadPhone}
                isCallLoading={isCallLoading}
                handleRunCallingAgent={handleRunCallingAgent}
                callResult={callResult}
                isCallAudioActive={isCallAudioActive}
                setIsCallAudioActive={setIsCallAudioActive}
                setWhatsappLogs={setWhatsappLogs}
                setActiveView={setActiveView}
                videoTitle={videoTitle}
                setVideoTitle={setVideoTitle}
                adBudget={adBudget}
                setAdBudget={setAdBudget}
                adPrompt={adPrompt}
                setAdPrompt={setAdPrompt}
                isMetaLoading={isMetaLoading}
                handleRunMetaAds={handleRunMetaAds}
                metaAdResult={metaAdResult}
              />
            )}
          </div>
        </main>
      </div>

      <DashboardPrintModals
        selectedInvoiceForBill={selectedInvoiceForBill}
        setSelectedInvoiceForBill={setSelectedInvoiceForBill}
        selectedPoForBill={selectedPoForBill}
        setSelectedPoForBill={setSelectedPoForBill}
        selectedStaffForPayslip={selectedStaffForPayslip ? data.staff.find((s) => s.id === selectedStaffForPayslip.id) || selectedStaffForPayslip : null}
        setSelectedStaffForPayslip={setSelectedStaffForPayslip}
        isVoiceModalOpen={isVoiceModalOpen}
        setIsVoiceModalOpen={setIsVoiceModalOpen}
        data={data}
        isSimpleMode={isSimpleMode}
        currentYearMonth={currentYearMonth}
        daysInCurrentMonth={daysInCurrentMonth}
        getStaffAttendanceSummary={getStaffAttendanceSummary}
        setChatInput={setChatInput}
      />

      <DashboardModals
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        data={data}
        workspaceId={workspaceId}
        userRole={userRole}
        currentUser={currentUser}
        authMethod={authMethod}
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
        selectedPoForPayId={selectedPoForPayId}
        selectedCustomerForPay={selectedCustomerForPay}
        handleReceiveCustomerPayment={handleReceiveCustomerPayment}
        handleQuickAddProduct={handleQuickAddProduct}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <BillEditModal
        selectedBill={selectedBillForEdit}
        onClose={() => setSelectedBillForEdit(null)}
        data={data}
        userRole={userRole}
        isSimpleMode={isSimpleMode}
        onSaveBillEdit={handleSaveBillEdit}
        onAddBillPayment={handleAddBillPayment}
        onDeleteBill={(kind, id, billNo) => {
          if (kind === "pos") handleDeleteShopSale(id, billNo);
          else handleDeleteSale(id, billNo);
        }}
      />

      <PayuBillingModal
        open={payuBillingOpen}
        onClose={() => setPayuBillingOpen(false)}
        workspaceId={workspaceId}
        currentTierKey={data.businessProfile?.subscriptionTier}
        paymentStatus={data.businessProfile?.paymentStatus}
        onVerifiedRefresh={() => {
          fetch(`/api/crm/state?workspace=${encodeURIComponent(workspaceId)}`, {
            cache: "no-store",
            credentials: "include",
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((json) => {
              if (json?.syncedFromDb && json.state) {
                const merged = { ...initialMockState, ...json.state };
                dataRef.current = merged;
                setData(merged);
                try {
                  localStorage.setItem("dammerz_crm_state", JSON.stringify(merged));
                  localStorage.setItem("dammerz_business_profile", JSON.stringify(merged.businessProfile));
                } catch { }
              }
            })
            .catch(() => { });
        }}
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