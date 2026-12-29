"use client";

import React from "react";
import {
  Bot,
  ClipboardList,
  Factory,
  HardHat,
  HelpCircle,
  KeyRound,
  LayoutGrid,
  Lock,
  Plus,
  Printer,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Store,
  Users,
  Wallet,
  Warehouse,
  Wrench,
  X,
  Receipt,
} from "lucide-react";
import {
  BRANCH_TYPE_OPTIONS,
  BusinessAccountType,
  BusinessProfile,
  EXPENSE_CATEGORIES,
  MockState,
  STOCK_CATEGORIES,
  ShopBranchType,
  UserAccount,
  UserRole,
  defaultOwnerAccount,
  getBranchMeta,
  getSaleCollectibleDue,
  getShopSaleCreditDue,
} from "@/lib/data/mock-db";
import { CustomSelect, ModernSelect } from "@/components/ui/select";
import { BillCartLine, InlineBillProductPicker } from "@/components/dashboard/InlineBillProductPicker";
import {
  buildBillPaymentLedger,
  formatBillLedgerForWhatsApp,
  printReceiptArea,
} from "@/lib/dashboard/billing-helpers";

export type DashboardModalKey =
  | "none"
  | "site"
  | "warehouse"
  | "shop"
  | "pos_bill"
  | "customer_order"
  | "inventory"
  | "sale"
  | "purchase"
  | "staff"
  | "vendor"
  | "tender"
  | "dpr"
  | "transfer"
  | "grn"
  | "issue"
  | "voucher"
  | "user_login"
  | "business_profile"
  | "edit_approval"
  | "production"
  | "expense"
  | "quotation"
  | "stock_return"
  | "supplier_payment"
  | "customer_payment"
  | "help_guide";

export type DashboardViewKey =
  | "overview"
  | "sites"
  | "shops"
  | "inventory"
  | "staff"
  | "sales"
  | "purchases"
  | "vendors"
  | "tenders"
  | "dpr"
  | "approvals"
  | "ai_chat"
  | "whatsapp"
  | "ai_agents"
  | "reports"
  | "team_logins";

export interface StaffOnboardingSubmitOpts {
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
  onboardingChecklist?: {
    idVerified: boolean;
    bankKycAdded: boolean;
    siteInductionDone: boolean;
    safetyGearIssued: boolean;
    crmLoginGranted: boolean;
  };
  grantCrmLogin?: boolean;
  loginUsername?: string;
  loginPassword?: string;
  loginRole?: UserRole;
}

export interface DashboardModalsProps {
  modalOpen: DashboardModalKey;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  data: MockState;
  workspaceId: string;
  userRole: UserRole;
  currentUser: UserAccount | null;
  authMethod?: "password" | "google" | "payu";
  activeView: DashboardViewKey;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  isSimpleMode: boolean;
  pendingApprovalsCount: number;
  onOpenMobileMenu?: () => void;
  siteForm: {
    name: string;
    code: string;
    clientName: string;
    location: string;
    city: string;
    state: string;
    budget: string;
    managerName: string;
  };
  setSiteForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["siteForm"]>>;
  handleCreateSite: (e: React.FormEvent) => void;
  warehouseForm: {
    name: string;
    code: string;
    type: "central_hub" | "site_store";
    location: string;
    city: string;
    managerName: string;
    contactPhone: string;
    capacitySqft: string;
  };
  setWarehouseForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["warehouseForm"]>>;
  handleCreateWarehouse: (e: React.FormEvent) => void;
  inventoryForm: {
    siteId: string;
    name: string;
    category: string;
    unit: string;
    currentStock: string;
    minThreshold: string;
    unitCost: string;
  };
  setInventoryForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["inventoryForm"]>>;
  handleCreateInventory: (e: React.FormEvent) => void;
  saleForm: {
    siteId: string;
    invoiceNumber: string;
    clientName: string;
    clientBusinessName: string;
    clientPhone: string;
    clientAddress: string;
    clientGstin: string;
    itemsSummary: string;
    gstRatePct: string;
    amount: string;
    paymentStatus: "paid" | "partial" | "unpaid";
    paidAmount: string;
    partialMode: "CASH" | "UPI" | "CARD";
    partialPaidDate: string;
    billDate: string;
    dueDate: string;
  };
  setSaleForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["saleForm"]>>;
  handleCreateSale: (
    e: React.FormEvent,
    raOpts?: {
      billType?: "tax_invoice" | "ra_bill" | "milestone" | "amc";
      workDescription?: string;
      retentionPct?: number;
      tdsPct?: number;
      lineItems?: BillCartLine[];
    }
  ) => void;
  purchaseForm: {
    siteId: string;
    poNumber: string;
    vendorName: string;
    vendorGstin: string;
    itemsSummary: string;
    totalAmount: string;
    paymentStatus: "paid" | "pending" | "advance_paid";
    deliveryStatus: "ordered" | "in_transit" | "delivered";
  };
  setPurchaseForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["purchaseForm"]>>;
  handleCreatePurchase: (
    e: React.FormEvent,
    restockOpts?: { itemId?: number; qty?: number; autoRestock?: boolean }
  ) => void;
  staffForm: {
    siteId: string;
    name: string;
    roleType: "monthly_staff" | "daily_labor" | "contractor_team";
    salaryType: "daily_wage" | "monthly" | "theka";
    trade: string;
    phone: string;
    dailyWage: string;
    monthlySalary: string;
    thekaTitle: string;
    thekaAmount: string;
  };
  setStaffForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["staffForm"]>>;
  handleCreateStaff: (e: React.FormEvent, onboardingOpts?: StaffOnboardingSubmitOpts) => void;
  vendorForm: {
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    gstin: string;
    category: string;
    city: string;
    rating: string;
  };
  setVendorForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["vendorForm"]>>;
  handleCreateVendor: (e: React.FormEvent) => void;
  tenderForm: {
    title: string;
    tenderNumber: string;
    authority: string;
    estimatedValue: string;
    emdAmount: string;
    deadline: string;
    status: "draft" | "submitted" | "technical_eval" | "awarded" | "rejected";
  };
  setTenderForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["tenderForm"]>>;
  handleCreateTender: (e: React.FormEvent) => void;
  dprForm: {
    siteId: string;
    date: string;
    weather: string;
    laborCount: string;
    machineryActive: string;
    workCompleted: string;
    blockers: string;
    engineerName: string;
  };
  setDprForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["dprForm"]>>;
  handleCreateDpr: (e: React.FormEvent) => void;
  shopForm: {
    editingId: number | null;
    name: string;
    code: string;
    branchType: ShopBranchType;
    location: string;
    city: string;
    managerName: string;
    phone: string;
    monthlyTurnover: string;
  };
  setShopForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["shopForm"]>>;
  handleCreateShop: (e: React.FormEvent) => void;
  posForm: {
    shopId: string;
    customerName: string;
    customerBusinessName: string;
    customerPhone: string;
    customerAddress: string;
    customerGstin: string;
    gstRatePct: string;
    inventoryItemId: string;
    quantity: string;
    itemsSummary: string;
    paymentMode: "UPI" | "CASH" | "CARD" | "CREDIT" | "PARTIAL";
    paidAmount: string;
    partialMode: "CASH" | "UPI" | "CARD";
    partialPaidDate: string;
    date: string;
    totalAmount: string;
  };
  setPosForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["posForm"]>>;
  handleCreateShopSale: (
    e: React.FormEvent,
    lineItems?: Array<{ inventoryItemId: number; name: string; quantity: number; unit: string; unitPrice: number }>
  ) => void;
  orderForm: {
    shopId: string;
    customerName: string;
    customerBusinessName: string;
    customerPhone: string;
    customerGstin: string;
    deliveryAddress: string;
    inventoryItemId: string;
    quantity: string;
    itemsSummary: string;
    totalAmount: string;
    paymentStatus: "paid" | "unpaid" | "cod";
    channel: "Walk-In" | "WhatsApp" | "Phone Call" | "Counter";
    deliveryDate: string;
    deductStock: boolean;
  };
  setOrderForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["orderForm"]>>;
  handleCreateCustomerOrder: (
    e: React.FormEvent,
    lineItems?: Array<{ inventoryItemId: number; name: string; quantity: number; unit: string; unitPrice: number }>
  ) => void;
  transferForm: {
    fromLocation: string;
    toLocation: string;
    itemName: string;
    quantity: string;
    unit: string;
    vehicleNo: string;
    challanNo: string;
  };
  setTransferForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["transferForm"]>>;
  handleCreateTransfer: (e: React.FormEvent) => void;
  grnForm: {
    poNumber: string;
    vendorName: string;
    destination: string;
    itemName: string;
    quantity: string;
    unit: string;
    invoiceNo: string;
    qcStatus: "passed" | "rejected" | "conditional";
  };
  setGrnForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["grnForm"]>>;
  handleCreateGRN: (e: React.FormEvent) => void;
  issueForm: {
    location: string;
    contractorOrGang: string;
    workPackage: string;
    itemName: string;
    quantity: string;
    unit: string;
  };
  setIssueForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["issueForm"]>>;
  handleCreateIssue: (e: React.FormEvent) => void;
  selectedShopBillForPrint: MockState["shopSales"][0] | null;
  setSelectedShopBillForPrint: React.Dispatch<React.SetStateAction<MockState["shopSales"][0] | null>>;
  userForm: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
    assignedSite: string;
    phone: string;
  };
  setUserForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["userForm"]>>;
  handleCreateUser: (e: React.FormEvent) => void;
  profileDraft: BusinessProfile;
  setProfileDraft: React.Dispatch<React.SetStateAction<BusinessProfile>>;
  profileConfirmPassword: string;
  setProfileConfirmPassword: React.Dispatch<React.SetStateAction<string>>;
  profileConfirmError: string;
  setProfileConfirmError: React.Dispatch<React.SetStateAction<string>>;
  updateStateAndPersist: (updater: (prev: MockState) => MockState, overrideWorkspaceId?: string) => void;
  showToast: (msg: string) => void;
  triggerMotionConfirm: (type: "approved" | "declined" | "saved" | "ai", title: string, subtitle: string) => void;
  editingApprovalId: number | null;
  approvalEditForm: {
    summary: string;
    siteName: string;
    item: string;
    quantity: string;
    totalAmount: string;
    partyName: string;
  };
  setApprovalEditForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["approvalEditForm"]>>;
  approvalEditError: string;
  handleSaveApprovalEdit: (andApprove?: boolean) => Promise<void>;
  selectedPoForPayId?: number | null;
  selectedCustomerForPay?: { name: string; phone?: string; dueAmount?: number } | null;
  handleReceiveCustomerPayment?: (payload: {
    customerName: string;
    amount: number;
    paymentMode: "UPI" | "CASH" | "BANK";
    paymentDate?: string;
  }) => void;
  handleQuickAddProduct?: (payload: {
    name: string;
    category?: string;
    unit: string;
    unitCost: number;
    currentStock: number;
  }) => MockState["inventory"][number] | null;
}

export const DashboardModals: React.FC<DashboardModalsProps> = ({
  modalOpen,
  setModalOpen,
  data,
  workspaceId,
  userRole,
  currentUser,
  authMethod,
  activeView,
  setActiveView,
  isSimpleMode,
  pendingApprovalsCount,
  siteForm,
  setSiteForm,
  handleCreateSite,
  warehouseForm,
  setWarehouseForm,
  handleCreateWarehouse,
  inventoryForm,
  setInventoryForm,
  handleCreateInventory,
  saleForm,
  setSaleForm,
  handleCreateSale,
  purchaseForm,
  setPurchaseForm,
  handleCreatePurchase,
  staffForm,
  setStaffForm,
  handleCreateStaff,
  vendorForm,
  setVendorForm,
  handleCreateVendor,
  tenderForm,
  setTenderForm,
  handleCreateTender,
  dprForm,
  setDprForm,
  handleCreateDpr,
  shopForm,
  setShopForm,
  handleCreateShop,
  posForm,
  setPosForm,
  handleCreateShopSale,
  orderForm,
  setOrderForm,
  handleCreateCustomerOrder,
  transferForm,
  setTransferForm,
  handleCreateTransfer,
  grnForm,
  setGrnForm,
  handleCreateGRN,
  issueForm,
  setIssueForm,
  handleCreateIssue,
  selectedShopBillForPrint,
  setSelectedShopBillForPrint,
  userForm,
  setUserForm,
  handleCreateUser,
  profileDraft,
  setProfileDraft,
  profileConfirmPassword,
  setProfileConfirmPassword,
  profileConfirmError,
  setProfileConfirmError,
  updateStateAndPersist,
  showToast,
  triggerMotionConfirm,
  editingApprovalId,
  approvalEditForm,
  setApprovalEditForm,
  approvalEditError,
  handleSaveApprovalEdit,
  selectedPoForPayId,
  selectedCustomerForPay,
  handleReceiveCustomerPayment,
  handleQuickAddProduct,
}) => {
  const [quickAddSheetOpen, setQuickAddSheetOpen] = React.useState(false);

  const [prodTargetMode, setProdTargetMode] = React.useState<"existing" | "new">("existing");
  const [prodFinishedId, setProdFinishedId] = React.useState("");
  const [prodNewName, setProdNewName] = React.useState("");
  const [prodNewUnit, setProdNewUnit] = React.useState("Pcs");
  const [prodNewRate, setProdNewRate] = React.useState("");
  const [prodQty, setProdQty] = React.useState("");
  const [prodRawId, setProdRawId] = React.useState("");
  const [prodRawQty, setProdRawQty] = React.useState("");
  const [prodBranchId, setProdBranchId] = React.useState("");

  const findKnownBuyer = React.useCallback(
    (nameInput: string) => {
      const needle = nameInput.trim().toLowerCase();
      if (!needle) return null;
      for (const s of data.sales || []) {
        if (
          s.clientName.trim().toLowerCase() === needle ||
          (s.clientBusinessName || "").trim().toLowerCase() === needle
        ) {
          if (s.clientBusinessName || s.clientPhone || s.clientAddress || s.clientGstin) {
            return {
              businessName: s.clientBusinessName || "",
              phone: s.clientPhone || "",
              address: s.clientAddress || "",
              gstin: s.clientGstin || "",
            };
          }
        }
      }
      for (const ps of data.shopSales || []) {
        if (
          ps.customerName.trim().toLowerCase() === needle ||
          (ps.customerBusinessName || "").trim().toLowerCase() === needle
        ) {
          if (ps.customerBusinessName || ps.customerPhone || ps.customerAddress || ps.customerGstin) {
            return {
              businessName: ps.customerBusinessName || "",
              phone: ps.customerPhone && ps.customerPhone !== "+91 98000 00000" ? ps.customerPhone : "",
              address: ps.customerAddress || "",
              gstin: ps.customerGstin || "",
            };
          }
        }
      }
      for (const ord of data.customerOrders || []) {
        if (
          ord.customerName.trim().toLowerCase() === needle ||
          (ord.customerBusinessName || "").trim().toLowerCase() === needle
        ) {
          return {
            businessName: ord.customerBusinessName || "",
            phone: ord.customerPhone && ord.customerPhone !== "+91 98000 00000" ? ord.customerPhone : "",
            address: ord.deliveryAddress && ord.deliveryAddress !== "Counter Pickup" ? ord.deliveryAddress : "",
            gstin: ord.customerGstin || "",
          };
        }
      }
      return null;
    },
    [data.sales, data.shopSales, data.customerOrders]
  );

  // Expense (Kharch) local modal state
  const [expTitle, setExpTitle] = React.useState("");
  const [expCategory, setExpCategory] = React.useState<string>(EXPENSE_CATEGORIES[2]);
  const [expAmount, setExpAmount] = React.useState("");
  const [expPayMode, setExpPayMode] = React.useState<"CASH" | "UPI" | "BANK">("CASH");
  const [expDate, setExpDate] = React.useState(() => new Date().toISOString().split("T")[0]);
  const [expBranchName, setExpBranchName] = React.useState("");

  // Quotation / Estimate local modal state
  const [quoteCustomer, setQuoteCustomer] = React.useState("");
  const [quotePhone, setQuotePhone] = React.useState("");
  const [quoteItemId, setQuoteItemId] = React.useState("");
  const [quoteQty, setQuoteQty] = React.useState("");
  const [quoteSummary, setQuoteSummary] = React.useState("");
  const [quoteAmount, setQuoteAmount] = React.useState("");
  const [quoteValidUntil, setQuoteValidUntil] = React.useState(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().split("T")[0];
  });

  // Stock Return (Maal Wapsi) local modal state
  const [retType, setRetType] = React.useState<"sales_return" | "purchase_return">("sales_return");
  const [retParty, setRetParty] = React.useState("");
  const [retItemId, setRetItemId] = React.useState("");
  const [retQty, setRetQty] = React.useState("");
  const [retRefund, setRetRefund] = React.useState("");
  const [retReason, setRetReason] = React.useState("Damaged / Excess Return");
  const [retDate, setRetDate] = React.useState(() => new Date().toISOString().split("T")[0]);

  // Partial Supplier Payment local modal state
  const [supPoId, setSupPoId] = React.useState("");
  const [supPayAmt, setSupPayAmt] = React.useState("");
  const [supPayDate, setSupPayDate] = React.useState(() => new Date().toISOString().split("T")[0]);
  const [supPayMode, setSupPayMode] = React.useState<"UPI" | "CASH" | "BANK">("UPI");

  // Multi-item POS, Sale & Order Cart + Purchase Restock + Customer Udhar Collection
  type ModalCartLine = BillCartLine;
  const [posCart, setPosCart] = React.useState<ModalCartLine[]>([]);
  const [orderCart, setOrderCart] = React.useState<ModalCartLine[]>([]);
  const [saleCart, setSaleCart] = React.useState<ModalCartLine[]>([]);
  const [salePickId, setSalePickId] = React.useState("");
  const [salePickQty, setSalePickQty] = React.useState("");
  const [poRestockItemId, setPoRestockItemId] = React.useState("");
  const [poRestockQty, setPoRestockQty] = React.useState("");
  const [poAutoRestock, setPoAutoRestock] = React.useState(true);
  const [custPayName, setCustPayName] = React.useState("");
  const [custPayAmt, setCustPayAmt] = React.useState("");
  const [custPayMode, setCustPayMode] = React.useState<"UPI" | "CASH" | "BANK">("UPI");
  const [custPayDate, setCustPayDate] = React.useState(() => new Date().toISOString().split("T")[0]);
  const [posPrintSize, setPosPrintSize] = React.useState<"thermal-80" | "thermal-58" | "a4">("thermal-80");
  const [raBillType, setRaBillType] = React.useState<"tax_invoice" | "ra_bill" | "milestone" | "amc">("tax_invoice");
  const [raWorkDesc, setRaWorkDesc] = React.useState("");
  const [raRetentionPct, setRaRetentionPct] = React.useState("0");
  const [raTdsPct, setRaTdsPct] = React.useState("0");
  const [showAdvServiceBilling, setShowAdvServiceBilling] = React.useState(false);

  // Employee 3-Step Onboarding Wizard state
  const [staffStep, setStaffStep] = React.useState<1 | 2 | 3>(1);
  const [empCode, setEmpCode] = React.useState("");
  const [empJoinDate, setEmpJoinDate] = React.useState(() => new Date().toISOString().split("T")[0]);
  const [empEmail, setEmpEmail] = React.useState("");
  const [empEmergency, setEmpEmergency] = React.useState("");
  const [empDept, setEmpDept] = React.useState("Site Execution");
  const [empManager, setEmpManager] = React.useState("");
  const [empIdType, setEmpIdType] = React.useState<"Aadhaar" | "PAN" | "Voter ID" | "Driving License">("Aadhaar");
  const [empIdLast4, setEmpIdLast4] = React.useState("");
  const [empPan, setEmpPan] = React.useState("");
  const [empBank, setEmpBank] = React.useState("");
  const [empIfsc, setEmpIfsc] = React.useState("");
  const [empUan, setEmpUan] = React.useState("");
  const [empCheckId, setEmpCheckId] = React.useState(false);
  const [empCheckInduction, setEmpCheckInduction] = React.useState(false);
  const [empCheckSafety, setEmpCheckSafety] = React.useState(false);
  const [empGrantLogin, setEmpGrantLogin] = React.useState(false);
  const [empLoginRole, setEmpLoginRole] = React.useState<UserRole>("site_engineer");
  const [empLoginUser, setEmpLoginUser] = React.useState("");
  const [empLoginPass, setEmpLoginPass] = React.useState("");
  const [userStaffPickId, setUserStaffPickId] = React.useState("");

  const customerUdharParties = React.useMemo(() => {
    const map = new Map<string, { name: string; phone: string; dueAmount: number }>();
    for (const s of data.sales || []) {
      const k = s.clientName.trim().toLowerCase();
      if (!k) continue;
      const due = getSaleCollectibleDue(s);
      const ex = map.get(k);
      if (ex) ex.dueAmount += due;
      else map.set(k, { name: s.clientName.trim(), phone: "", dueAmount: due });
    }
    for (const b of data.shopSales || []) {
      const k = (b.customerName || "").trim().toLowerCase();
      if (!k) continue;
      const due = getShopSaleCreditDue(b);
      const ex = map.get(k);
      if (ex) {
        ex.dueAmount += due;
        if (!ex.phone && b.customerPhone) ex.phone = b.customerPhone;
      } else {
        map.set(k, { name: b.customerName.trim(), phone: b.customerPhone || "", dueAmount: due });
      }
    }
    for (const o of data.customerOrders || []) {
      const k = (o.customerName || "").trim().toLowerCase();
      if (!k) continue;
      if (!map.has(k)) {
        map.set(k, { name: o.customerName.trim(), phone: o.customerPhone || "", dueAmount: 0 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.dueAmount - a.dueAmount);
  }, [data.sales, data.shopSales, data.customerOrders]);

  React.useEffect(() => {
    if (modalOpen === "production" && data.inventory.length === 0) {
      setProdTargetMode("new");
    }
  }, [modalOpen, data.inventory.length]);

  React.useEffect(() => {
    if (
      modalOpen === "inventory" &&
      data.businessProfile?.accountType === "product_based" &&
      !inventoryForm.name &&
      inventoryForm.category === "Cement" &&
      inventoryForm.unit === "Bags"
    ) {
      setInventoryForm((prev) => ({
        ...prev,
        category: "General Store",
        unit: "Pcs",
        minThreshold: prev.minThreshold === "50" ? "10" : prev.minThreshold,
      }));
    }
  }, [modalOpen, data.businessProfile?.accountType, inventoryForm.name, inventoryForm.category, inventoryForm.unit, setInventoryForm]);

  React.useEffect(() => {
    if (modalOpen === "supplier_payment") {
      const unpaid = data.purchases.filter((p) => p.paymentStatus !== "paid");
      const target =
        (selectedPoForPayId ? unpaid.find((p) => p.id === selectedPoForPayId) : null) || unpaid[0];
      if (target) {
        setSupPoId(String(target.id));
        const rem = Math.max(0, target.totalAmount - (target.paidAmount || 0));
        setSupPayAmt(String(rem));
      }
      setSupPayDate(new Date().toISOString().split("T")[0]);
      setSupPayMode("UPI");
    }
    if (modalOpen === "stock_return") {
      setRetDate(new Date().toISOString().split("T")[0]);
    }
    if (modalOpen === "pos_bill") {
      setPosCart([]);
    }
    if (modalOpen === "customer_order") {
      setOrderCart([]);
    }
    if (modalOpen === "purchase") {
      setPoRestockItemId("");
      setPoRestockQty("");
      setPoAutoRestock(true);
    }
    if (modalOpen === "sale") {
      setSaleCart([]);
      setSalePickId("");
      setSalePickQty("");
      setRaBillType("tax_invoice");
      setRaWorkDesc("");
      setRaRetentionPct("0");
      setRaTdsPct("0");
      setShowAdvServiceBilling(false);
    }
    if (modalOpen === "staff") {
      setStaffStep(1);
      setEmpCode(`EMP-${101 + (data.staff?.length || 0)}`);
      setEmpJoinDate(new Date().toISOString().split("T")[0]);
      setEmpEmail("");
      setEmpEmergency("");
      setEmpDept(data.businessProfile?.accountType === "product_based" ? "Store & Sales Operations" : "Site Execution");
      setEmpManager(data.businessProfile?.ownerName || "");
      setEmpIdType("Aadhaar");
      setEmpIdLast4("");
      setEmpPan("");
      setEmpBank("");
      setEmpIfsc("");
      setEmpUan("");
      setEmpCheckId(false);
      setEmpCheckInduction(false);
      setEmpCheckSafety(false);
      setEmpGrantLogin(false);
      setEmpLoginRole("site_engineer");
      setEmpLoginUser("");
      setEmpLoginPass(`Dmr@${Math.floor(1000 + Math.random() * 9000)}`);
    }
    if (modalOpen === "user_login") {
      setUserStaffPickId("");
    }
    if (modalOpen === "customer_payment") {
      const withDue = customerUdharParties.filter((c) => c.dueAmount > 0);
      const picked =
        (selectedCustomerForPay?.name
          ? customerUdharParties.find(
            (c) => c.name.toLowerCase() === selectedCustomerForPay.name.toLowerCase()
          ) || {
            name: selectedCustomerForPay.name,
            phone: selectedCustomerForPay.phone || "",
            dueAmount: selectedCustomerForPay.dueAmount || 0,
          }
          : null) || withDue[0];
      if (picked) {
        setCustPayName(picked.name);
        setCustPayAmt(String(Math.max(0, Math.round(picked.dueAmount))));
      } else {
        setCustPayName("");
        setCustPayAmt("");
      }
      setCustPayMode("UPI");
      setCustPayDate(new Date().toISOString().split("T")[0]);
    }
  }, [modalOpen, selectedPoForPayId, selectedCustomerForPay, customerUdharParties, data.purchases]);

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.abs(Number(expAmount) || 0);
    if (amt <= 0) {
      showToast("Please enter expense amount (₹).");
      return;
    }
    const cleanTitle = expTitle.trim() || expCategory;
    const defaultLocationName =
      data.businessProfile?.accountType === "product_based"
        ? (data.shops || [])[0]?.name
        : data.sites[0]?.name;
    const newExp = {
      id: Date.now(),
      title: cleanTitle,
      category: expCategory,
      amount: amt,
      paymentMode: expPayMode,
      date: expDate || new Date().toISOString().split("T")[0],
      branchName: expBranchName || defaultLocationName || data.businessProfile?.companyName || "Main",
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      expenses: [newExp, ...(prev.expenses || [])],
    }));
    setExpTitle("");
    setExpAmount("");
    setModalOpen("none");
    showToast(`Expense logged: ${cleanTitle} (₹${amt.toLocaleString("en-IN")})`);
    triggerMotionConfirm("saved", "EXPENSE RECORDED", `${cleanTitle} • ₹${amt.toLocaleString("en-IN")}`);
  };

  const handleSaveQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.abs(Number(quoteAmount) || 0);
    if (!quoteCustomer.trim() || amt <= 0) {
      showToast("Enter Customer Name and Estimate Amount.");
      return;
    }
    const picked = data.inventory.find((i) => String(i.id) === quoteItemId);
    const qtyNum = Number(quoteQty) || undefined;
    const newQuote = {
      id: Date.now(),
      quoteNumber: `EST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      customerName: quoteCustomer.trim(),
      customerPhone: quotePhone.trim(),
      validUntil: quoteValidUntil || new Date().toISOString().split("T")[0],
      itemsSummary:
        quoteSummary.trim() ||
        (picked && qtyNum ? `${qtyNum} ${picked.unit} ${picked.name}` : "Custom Material Quote"),
      inventoryItemId: picked?.id,
      quantity: qtyNum,
      totalAmount: amt,
      status: "sent" as const,
      createdDate: new Date().toISOString().split("T")[0],
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      quotations: [newQuote, ...(prev.quotations || [])],
    }));
    setQuoteCustomer("");
    setQuotePhone("");
    setQuoteQty("");
    setQuoteSummary("");
    setQuoteAmount("");
    setModalOpen("none");
    showToast(`Estimate ${newQuote.quoteNumber} created!`);
    triggerMotionConfirm("saved", "ESTIMATE CREATED", `${newQuote.quoteNumber} • ₹${amt.toLocaleString("en-IN")}`);
  };

  const handleSaveStockReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.abs(Number(retQty) || 0);
    const targetItem = data.inventory.find((i) => String(i.id) === retItemId) || data.inventory[0];
    if (!targetItem || qty <= 0) {
      showToast("Select a stock item and quantity.");
      return;
    }
    const refund = Math.abs(Number(retRefund) || qty * targetItem.unitCost);
    const newReturn = {
      id: Date.now(),
      returnNumber: `RET-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      returnType: retType,
      partyName: retParty.trim() || (retType === "sales_return" ? "Walk-In Customer" : "Supplier"),
      itemName: targetItem.name,
      inventoryItemId: targetItem.id,
      quantity: qty,
      unit: targetItem.unit,
      refundAmount: refund,
      reason: retReason.trim() || "Material Return",
      date: retDate || new Date().toISOString().split("T")[0],
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      stockReturns: [newReturn, ...(prev.stockReturns || [])],
      inventory: prev.inventory.map((it) => {
        if (it.id !== targetItem.id) return it;
        const nextStock =
          retType === "sales_return" ? it.currentStock + qty : Math.max(0, it.currentStock - qty);
        return {
          ...it,
          currentStock: nextStock,
          status: (nextStock === 0 ? "critical" : nextStock <= it.minThreshold ? "low_stock" : "healthy") as
            | "healthy"
            | "low_stock"
            | "critical",
        };
      }),
    }));
    setRetParty("");
    setRetQty("");
    setRetRefund("");
    setModalOpen("none");
    showToast(
      retType === "sales_return"
        ? `Customer Return saved: +${qty} ${targetItem.unit} added back to stock!`
        : `Supplier Return saved: -${qty} ${targetItem.unit} deducted from stock!`
    );
    triggerMotionConfirm(
      "saved",
      retType === "sales_return" ? "CUSTOMER RETURN (+STOCK)" : "SUPPLIER RETURN (-STOCK)",
      `${newReturn.returnNumber} • ${qty} ${targetItem.unit} ${targetItem.name}`
    );
  };

  const handleSaveSupplierPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPo = data.purchases.find((p) => String(p.id) === supPoId);
    const payAmt = Math.abs(Number(supPayAmt) || 0);
    if (!targetPo || payAmt <= 0) {
      showToast("Select a Supplier PO and valid payment amount.");
      return;
    }
    const prevPaid = targetPo.paidAmount || 0;
    const nextPaid = Math.min(targetPo.totalAmount, prevPaid + payAmt);
    const fullyPaid = nextPaid >= targetPo.totalAmount;
    const payDate = supPayDate || new Date().toISOString().split("T")[0];
    const payEntry = {
      id: `po-pay-${Date.now()}`,
      date: payDate,
      amount: payAmt,
      mode: supPayMode,
      note: fullyPaid ? "Final supplier settlement" : "Partial supplier payment",
    };
    updateStateAndPersist((prev) => ({
      ...prev,
      purchases: prev.purchases.map((po) =>
        po.id === targetPo.id
          ? {
            ...po,
            paidAmount: nextPaid,
            lastPaymentDate: payDate,
            paymentHistory: [...(po.paymentHistory || []), payEntry],
            paymentStatus: (fullyPaid ? "paid" : "advance_paid") as "paid" | "pending" | "advance_paid",
          }
          : po
      ),
    }));
    setSupPayAmt("");
    setModalOpen("none");
    showToast(
      fullyPaid
        ? `${targetPo.vendorName} fully settled!`
        : `Paid ₹${payAmt.toLocaleString("en-IN")} to ${targetPo.vendorName}`
    );
    triggerMotionConfirm(
      "saved",
      fullyPaid ? "SUPPLIER SETTLED" : "PART PAYMENT RECORDED",
      `${targetPo.poNumber} • ₹${payAmt.toLocaleString("en-IN")} paid`
    );
  };

  const handleSaveProductionBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const qtyMade = Math.abs(Number(prodQty) || 0);
    if (qtyMade <= 0) {
      showToast("Please enter Quantity Made (at least 1).");
      return;
    }

    const isCreatingNew = prodTargetMode === "new" || data.inventory.length === 0;
    const finishedItem = !isCreatingNew
      ? data.inventory.find((i) => String(i.id) === prodFinishedId) || data.inventory[0]
      : null;
    if (!isCreatingNew && !finishedItem) {
      showToast("Select a Ready Product or switch to New Item.");
      return;
    }
    if (isCreatingNew && !prodNewName.trim()) {
      showToast("Please enter Ready Product name.");
      return;
    }

    const rawItem = prodRawId ? data.inventory.find((i) => String(i.id) === prodRawId) : null;
    const rawUsed = Math.abs(Number(prodRawQty) || 0);
    const branch = (data.shops || []).find((s) => String(s.id) === prodBranchId) || (data.shops || [])[0];
    const readyName = finishedItem ? finishedItem.name : prodNewName.trim();
    const readyUnit = finishedItem ? finishedItem.unit : prodNewUnit.trim() || "Pcs";

    updateStateAndPersist((prev) => {
      let nextInv = prev.inventory.map((item) => {
        if (rawItem && item.id === rawItem.id && rawUsed > 0) {
          const nextQty = Math.max(0, item.currentStock - rawUsed);
          return {
            ...item,
            currentStock: nextQty,
            status: (nextQty === 0 ? "critical" : nextQty <= item.minThreshold ? "low_stock" : "healthy") as
              | "healthy"
              | "low_stock"
              | "critical",
          };
        }
        if (finishedItem && item.id === finishedItem.id) {
          const nextQty = item.currentStock + qtyMade;
          return {
            ...item,
            currentStock: nextQty,
            status: (nextQty === 0 ? "critical" : nextQty <= item.minThreshold ? "low_stock" : "healthy") as
              | "healthy"
              | "low_stock"
              | "critical",
          };
        }
        return item;
      });

      if (isCreatingNew) {
        const minThr = Math.max(5, Math.round(qtyMade * 0.2));
        nextInv = [
          {
            id: Date.now(),
            siteId: branch?.id || 1,
            siteName: branch?.name || "Production Unit",
            name: readyName,
            category: "Finished Goods",
            unit: readyUnit,
            currentStock: qtyMade,
            minThreshold: minThr,
            unitCost: Number(prodNewRate) || 100,
            status: "healthy" as const,
          },
          ...nextInv,
        ];
      }

      const nextIssues =
        rawItem && rawUsed > 0
          ? [
            {
              id: Date.now() + 1,
              misNo: `PROD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
              location: branch?.name || rawItem.siteName,
              contractorOrGang: "Production Batch",
              workPackage: `Made ${qtyMade} ${readyUnit} ${readyName}`,
              itemName: rawItem.name,
              quantity: rawUsed,
              unit: rawItem.unit,
              date: new Date().toISOString().split("T")[0],
              issuedBy: currentUser?.name || "Owner",
            },
            ...(prev.materialIssues || []),
          ]
          : prev.materialIssues || [];

      return { ...prev, inventory: nextInv, materialIssues: nextIssues };
    });

    const speakMsg = `${qtyMade} ${readyUnit} ${readyName} stock mein add ho gaya`;
    if (typeof window !== "undefined" && "speechSynthesis" in window && localStorage.getItem("dammerz_soundbox") !== "off") {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(speakMsg);
        u.lang = "en-IN";
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch { }
    }

    setProdQty("");
    setProdNewName("");
    setProdRawQty("");
    setModalOpen("none");
    showToast(`Added +${qtyMade} ${readyUnit} ${readyName}${rawItem && rawUsed > 0 ? ` (used ${rawUsed} ${rawItem.unit} ${rawItem.name})` : ""}!`);
    triggerMotionConfirm("saved", "READY STOCK UPDATED", `+${qtyMade} ${readyUnit} ${readyName} added to stock`);
  };

  return (
    <>
      {/* Add Site Modal */}
      {modalOpen === "site" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Add New Construction Site / Project</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSite} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DLF CyberCity Tower C"
                    value={siteForm.name}
                    onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Site Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SITE-DEL-02"
                    value={siteForm.code}
                    onChange={(e) => setSiteForm({ ...siteForm, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Name</label>
                  <input
                    type="text"
                    placeholder="e.g. DLF Commercial Ltd"
                    value={siteForm.clientName}
                    onChange={(e) => setSiteForm({ ...siteForm, clientName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Manager</label>
                  <input
                    type="text"
                    placeholder="e.g. Vikram Malhotra"
                    value={siteForm.managerName}
                    onChange={(e) => setSiteForm({ ...siteForm, managerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="Gurugram"
                    value={siteForm.city}
                    onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="Haryana"
                    value={siteForm.state}
                    onChange={(e) => setSiteForm({ ...siteForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budget (INR)</label>
                  <input
                    type="number"
                    placeholder="15000000"
                    value={siteForm.budget}
                    onChange={(e) => setSiteForm({ ...siteForm, budget: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Site Street Location</label>
                <input
                  type="text"
                  placeholder="e.g. Golf Course Extension Road, Sector 65"
                  value={siteForm.location}
                  onChange={(e) => setSiteForm({ ...siteForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Create Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shared Datalist of Warehouses, Shops & Sites for Transfers / GRN / Issue */}
      <datalist id="dammerz-locations-datalist">
        {(data.warehouses || []).map((wh) => (
          <option key={`dl-wh-${wh.id}`} value={wh.name}>
            {wh.code} • Warehouse
          </option>
        ))}
        {(data.shops || []).map((sh) => (
          <option key={`dl-sh-${sh.id}`} value={sh.name}>
            {sh.code} • Shop
          </option>
        ))}
        {data.sites.map((st) => (
          <option key={`dl-st-${st.id}`} value={st.name}>
            {st.code} • Site
          </option>
        ))}
      </datalist>

      {/* Shared Datalist of Materials & SKUs for Transfers / GRN / Issue */}
      <datalist id="dammerz-inventory-datalist">
        {Array.from(new Map((data.inventory || []).map((item) => [item.name, item])).values()).map((item) => (
          <option key={`dl-inv-${item.id}`} value={item.name}>
            {item.category} • {item.unit}
          </option>
        ))}
      </datalist>

      {/* Shared Datalist of Vendors for PO Creation */}
      <datalist id="dammerz-vendors-datalist">
        {data.vendors.map((v) => (
          <option key={`dl-ven-${v.id}`} value={v.name}>
            {v.category} • {v.gstin}
          </option>
        ))}
      </datalist>

      {/* Add Warehouse / Godown Modal */}
      {modalOpen === "warehouse" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Warehouse className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode
                      ? "Add New Godown / Warehouse"
                      : data.businessProfile?.accountType !== "product_based"
                        ? "Add Central Stockyard / Site Storehouse"
                        : "Add Central Warehouse / Site Store"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isSimpleMode || data.businessProfile?.accountType === "product_based"
                      ? "Store stock separately from sites/shops & track transfers"
                      : "Set up a central yard or project site store to control stock & site issues"}
                  </p>
                </div>
              </div>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateWarehouse} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Godown / Warehouse Name *" : "Warehouse / Yard Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isSimpleMode ? "e.g. Back Road Cement Godown" : "e.g. Central Stockyard - Manesar"}
                    value={warehouseForm.name}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warehouse Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank (WH-01)"
                    value={warehouseForm.code}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Warehouse Type</label>
                <ModernSelect
                  value={warehouseForm.type}
                  onChange={(e) =>
                    setWarehouseForm({ ...warehouseForm, type: e.target.value as "central_hub" | "site_store" })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                >
                  <option value="central_hub">{!isSimpleMode && data.businessProfile?.accountType !== "product_based" ? "Central Warehouse / Stockyard (Hub)" : "Central Warehouse / Main Godown (Hub)"}</option>
                  <option value="site_store">{!isSimpleMode && data.businessProfile?.accountType !== "product_based" ? "Site Store / Project Storehouse (Spoke)" : "Site Store / Branch Godown (Spoke)"}</option>
                </ModernSelect>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address / Sector Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Plot 88, Sector 8 IMT"
                    value={warehouseForm.location}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={warehouseForm.city}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Storekeeper / In-Charge</label>
                  <input
                    type="text"
                    placeholder="e.g. Suresh Nair"
                    value={warehouseForm.managerName}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, managerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98101 22334"
                    value={warehouseForm.contactPhone}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacity (Sq.Ft)</label>
                  <input
                    type="number"
                    placeholder="10000"
                    value={warehouseForm.capacitySqft}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, capacitySqft: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  {isSimpleMode
                    ? "Save Godown"
                    : data.businessProfile?.accountType !== "product_based"
                      ? "Save Storehouse"
                      : "Create Warehouse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Inventory Modal */}
      {modalOpen === "inventory" && (() => {
        const isProductAcc = data.businessProfile?.accountType === "product_based";
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-950 text-base">
                  {isProductAcc
                    ? isSimpleMode
                      ? "Add Product to Catalog (Naya Product)"
                      : "Add Product & Opening Stock"
                    : "Add Material / Inventory Stock"}
                </h3>
                <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateInventory} className="mt-4 space-y-3.5 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-semibold text-slate-700 tracking-tight">
                      {isProductAcc
                        ? "Assign to Warehouse / Godown / Shop *"
                        : !isSimpleMode
                          ? "Assign to Storehouse / Project Site *"
                          : "Assign to Warehouse / Site *"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setModalOpen("warehouse")}
                      className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{!isSimpleMode && !isProductAcc ? "New Storehouse" : "New Warehouse"}</span>
                    </button>
                  </div>
                  <ModernSelect
                    value={inventoryForm.siteId}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, siteId: e.target.value })}
                    className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 shadow-xs hover:border-slate-300"
                  >
                    <option value="">Auto-select Default Location</option>
                    {(data.warehouses || []).length > 0 && (
                      <optgroup label={!isSimpleMode && !isProductAcc ? "Storehouses & Central Yards" : "Warehouses & Godowns"}>
                        {(data.warehouses || []).map((wh) => (
                          <option key={`wh-${wh.id}`} value={`wh:${wh.id}`}>
                            {wh.name} ({wh.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {isProductAcc ? (
                      <optgroup label="Branches, Shops & Manufacturing Units">
                        {(data.shops || []).length === 0 ? (
                          <option value="loc:1">Main Branch / Shop</option>
                        ) : (
                          (data.shops || []).map((s) => (
                            <option key={`loc-${s.id}`} value={`loc:${s.id}`}>
                              {s.name} ({getBranchMeta(s.branchType).shortLabel})
                            </option>
                          ))
                        )}
                      </optgroup>
                    ) : (
                      <optgroup label="Projects & Construction Sites">
                        {data.sites.length === 0 ? (
                          <option value="loc:1">Main Default Site</option>
                        ) : (
                          data.sites.map((s) => (
                            <option key={`loc-${s.id}`} value={`loc:${s.id}`}>
                              {s.name} ({s.code})
                            </option>
                          ))
                        )}
                      </optgroup>
                    )}
                  </ModernSelect>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {isProductAcc ? "Product Name *" : isSimpleMode ? "Item Name *" : "Material Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        isProductAcc
                          ? "e.g. LED Bulb 9W / Garam Masala 100g"
                          : "e.g. UltraTech Super Cement 53"
                      }
                      value={inventoryForm.name}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <CustomSelect
                    label="Category"
                    value={inventoryForm.category}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, category: e.target.value })}
                    options={STOCK_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Unit</label>
                    <input
                      type="text"
                      placeholder={isProductAcc ? "Pcs, Kg, Box, Bag, Ltr" : "Bags, Tons, Brass"}
                      value={inventoryForm.unit}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, unit: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Current Stock *</label>
                    <input
                      type="number"
                      required
                      placeholder="50"
                      value={inventoryForm.currentStock}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, currentStock: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Min Alert Level</label>
                    <input
                      type="number"
                      placeholder="10"
                      value={inventoryForm.minThreshold}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, minThreshold: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isProductAcc ? "Selling Price / Rate (INR)" : "Unit Cost (INR)"}
                  </label>
                  <input
                    type="number"
                    placeholder={isProductAcc ? "e.g. 150" : "e.g. 385"}
                    value={inventoryForm.unitCost}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, unitCost: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen("none")}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                  >
                    {isProductAcc ? "Save Product" : "Save Material"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Add Sale Invoice Modal */}
      <datalist id="dammerz-customer-list">
        {customerUdharParties.map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>

      {modalOpen === "sale" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">
                {data.businessProfile?.accountType === "product_based"
                  ? isSimpleMode
                    ? "New Customer Bill (Bikri Bill)"
                    : "Create Customer Tax Invoice"
                  : isSimpleMode
                    ? "New Client / RA Bill (Bikri)"
                    : "Generate Client / RA GST Invoice"}
              </h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) =>
                handleCreateSale(e, {
                  ...(!isSimpleMode && data.businessProfile?.accountType !== "product_based"
                    ? {
                      billType: raBillType,
                      workDescription: raWorkDesc.trim() || undefined,
                      retentionPct: Number(raRetentionPct) || 0,
                      tdsPct: Number(raTdsPct) || 0,
                    }
                    : {}),
                  ...(saleCart.length > 0 ? { lineItems: saleCart } : {}),
                })
              }
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Bill # (Auto if blank)" : "Invoice / RA Bill #"}
                  </label>
                  <input
                    type="text"
                    placeholder={data.businessProfile?.accountType === "product_based" ? "Auto: INV-1001" : "Auto: RA-01 / INV-1001"}
                    value={saleForm.invoiceNumber}
                    onChange={(e) => setSaleForm({ ...saleForm, invoiceNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label={data.businessProfile?.accountType === "product_based" ? "Shop / Branch" : "Assign to Site"}
                  value={saleForm.siteId}
                  onChange={(e) => setSaleForm({ ...saleForm, siteId: e.target.value })}
                  options={
                    data.businessProfile?.accountType === "product_based"
                      ? [
                        ...((data.shops || []).length === 0 ? [{ value: "1", label: "Main Shop" }] : []),
                        ...(data.shops || []).map((s) => ({ value: s.id, label: s.name })),
                      ]
                      : [
                        ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                        ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                      ]
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode
                      ? "Customer Name (Kharedar ka Naam)"
                      : data.businessProfile?.accountType === "product_based"
                        ? "Customer / Contact Name *"
                        : "Client Contact Name *"}
                  </label>
                  <input
                    type="text"
                    list="dammerz-customer-list"
                    required={!isSimpleMode}
                    placeholder={
                      isSimpleMode
                        ? "Walk-In / e.g. Ramesh Verma"
                        : data.businessProfile?.accountType === "product_based"
                          ? "e.g. Ramesh Verma"
                          : "e.g. Rajesh Gupta"
                    }
                    value={saleForm.clientName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const known = findKnownBuyer(val);
                      setSaleForm((prev) => ({
                        ...prev,
                        clientName: val,
                        clientBusinessName: prev.clientBusinessName || known?.businessName || "",
                        clientPhone: prev.clientPhone || known?.phone || "",
                        clientAddress: prev.clientAddress || known?.address || "",
                        clientGstin: prev.clientGstin || known?.gstin || "",
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Buyer Phone (Mobile No)" : "Buyer Phone / WhatsApp"}
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98100 00000"
                    value={saleForm.clientPhone}
                    onChange={(e) => setSaleForm({ ...saleForm, clientPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">
                    {isSimpleMode
                      ? "Buyer Business & Address (Kharedar ki Dukaan aur Pata)"
                      : "Billed To — Buyer Business, Address & GSTIN"}
                  </span>
                  <span className="text-[10px] text-slate-500">Shown on PDF Bill</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {isSimpleMode ? "Buyer Business / Shop Name (Dukaan)" : "Buyer Business / Firm Name"}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sharma Hardware & Traders"
                      value={saleForm.clientBusinessName}
                      onChange={(e) => setSaleForm({ ...saleForm, clientBusinessName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {isSimpleMode ? "Buyer GSTIN (Agar party ka GST ho)" : "Buyer GSTIN (Optional for B2C)"}
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      placeholder="e.g. 07AABCU9603R1ZM"
                      value={saleForm.clientGstin}
                      onChange={(e) => setSaleForm({ ...saleForm, clientGstin: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    {isSimpleMode ? "Buyer Full Address (Kharedar ka Pata)" : "Buyer Billing / Delivery Address"}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Plot 45, Main Market, Gurugram, Haryana - 122001"
                    value={saleForm.clientAddress}
                    onChange={(e) => setSaleForm({ ...saleForm, clientAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              {(data.inventory.length > 0 || Boolean(handleQuickAddProduct)) && (
                <InlineBillProductPicker
                  inventory={data.inventory}
                  cart={saleCart}
                  setCart={setSaleCart}
                  selectedItemId={salePickId}
                  qtyInput={salePickQty}
                  onQuickAddProduct={handleQuickAddProduct}
                  isSimpleMode={isSimpleMode}
                  accent="blue"
                  showToast={showToast}
                  onSelectionPreview={(itemId, qStr, previewSummary, previewTotal) => {
                    setSalePickId(itemId);
                    setSalePickQty(qStr);
                    if (previewSummary || previewTotal) {
                      setSaleForm((prev) => ({
                        ...prev,
                        itemsSummary: previewSummary || prev.itemsSummary,
                        amount: previewTotal || prev.amount,
                      }));
                    }
                  }}
                  onCartSynced={(summary, totalStr) => {
                    setSalePickId("");
                    setSalePickQty("");
                    setSaleForm((prev) => ({
                      ...prev,
                      itemsSummary: summary,
                      amount: totalStr,
                    }));
                  }}
                />
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  {isSimpleMode ? "Items / Work Details (Samaan ya Kaam)" : "Items / Service Description"}
                </label>
                <input
                  type="text"
                  placeholder="e.g. 40 Bags UltraTech Cement + 200 Kg TMT Bars"
                  value={saleForm.itemsSummary}
                  onChange={(e) => setSaleForm({ ...saleForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Bill Amount (₹) *" : "Base Amount (INR) *"}
                  </label>
                  <input
                    type="number"
                    required
                    placeholder={isSimpleMode ? "e.g. 2500" : "e.g. 100000"}
                    value={saleForm.amount}
                    onChange={(e) => setSaleForm({ ...saleForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "GST Tax % (Agar lagana ho)" : "GST Slab (%)"}
                  </label>
                  <ModernSelect
                    value={saleForm.gstRatePct || (isSimpleMode ? "0" : "18")}
                    onChange={(e) => setSaleForm({ ...saleForm, gstRatePct: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-semibold"
                  >
                    <option value="0">{isSimpleMode ? "0% (Bina GST / Memo)" : "0% (Exempt / Non-GST)"}</option>
                    <option value="5">5% GST (2.5% + 2.5%)</option>
                    <option value="12">12% GST (6% + 6%)</option>
                    <option value="18">18% GST (9% + 9%)</option>
                    <option value="28">28% GST (14% + 14%)</option>
                  </ModernSelect>
                </div>
                <CustomSelect
                  label="Payment Status"
                  value={saleForm.paymentStatus}
                  onChange={(e) => setSaleForm({ ...saleForm, paymentStatus: e.target.value as "paid" | "partial" | "unpaid" })}
                  options={[
                    { value: "unpaid", label: isSimpleMode ? "Full Credit (Udhar)" : "Unpaid" },
                    { value: "partial", label: isSimpleMode ? "Partial Paid (Jama + Udhar)" : "Partial Paid (Paid + Credit)" },
                    { value: "paid", label: isSimpleMode ? "Full Paid (Jama)" : "Paid" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { key: "paid", label: isSimpleMode ? "Full Paid" : "Full Paid" },
                    { key: "partial", label: isSimpleMode ? "Partial (Jama+Udhar)" : "Partial Paid" },
                    { key: "unpaid", label: isSimpleMode ? "Full Udhar" : "Full Credit" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSaleForm({ ...saleForm, paymentStatus: opt.key })}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold transition ${saleForm.paymentStatus === opt.key
                      ? opt.key === "paid"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : opt.key === "partial"
                          ? "bg-amber-500 text-white shadow-sm"
                          : "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-white/70"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {saleForm.amount && (() => {
                const rate = Number(saleForm.gstRatePct !== "" ? saleForm.gstRatePct : isSimpleMode ? "0" : "18") || 0;
                const base = Number(saleForm.amount) || 0;
                const gst = rate > 0 ? Math.round((base * rate) / 100) : 0;
                return (
                  <div className="px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-200 text-[11px] flex items-center justify-between text-blue-950">
                    <span>
                      Base ₹{base.toLocaleString("en-IN")} + {rate}% GST (₹{gst.toLocaleString("en-IN")})
                    </span>
                    <span className="font-extrabold">
                      Bill Total: ₹{(base + gst).toLocaleString("en-IN")}
                    </span>
                  </div>
                );
              })()}

              {saleForm.paymentStatus === "partial" && (() => {
                const rate = Number(saleForm.gstRatePct !== "" ? saleForm.gstRatePct : isSimpleMode ? "0" : "18") || 0;
                const base = Number(saleForm.amount) || 0;
                const gst = rate > 0 ? Math.round((base * rate) / 100) : 0;
                const billTotal = base + gst;
                const paidNow = Math.max(0, Number(saleForm.paidAmount) || 0);
                const creditLeft = Math.max(0, billTotal - paidNow);
                return (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-950">
                        Partial Payment Split (Paid Now + Credit / Udhar)
                      </span>
                      {billTotal > 0 && (
                        <span className="text-[11px] font-bold text-amber-800">
                          Total: ₹{billTotal.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Paid Now / Jama (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={billTotal > 0 ? billTotal : undefined}
                          placeholder={isSimpleMode ? "e.g. 5000" : "Amount received now"}
                          value={saleForm.paidAmount}
                          onChange={(e) => setSaleForm({ ...saleForm, paidAmount: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Received Via
                        </label>
                        <ModernSelect
                          value={saleForm.partialMode}
                          onChange={(e) =>
                            setSaleForm({ ...saleForm, partialMode: e.target.value as "CASH" | "UPI" | "CARD" })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-semibold"
                        >
                          <option value="CASH">Cash</option>
                          <option value="UPI">UPI (GPay / PhonePe)</option>
                          <option value="CARD">Card / Bank</option>
                        </ModernSelect>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Paid Date
                        </label>
                        <input
                          type="date"
                          value={saleForm.partialPaidDate || saleForm.billDate || new Date().toISOString().split("T")[0]}
                          onChange={(e) => setSaleForm({ ...saleForm, partialPaidDate: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                      </div>
                    </div>
                    {billTotal > 0 && (
                      <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
                        <div className="p-2 rounded-lg bg-white border border-amber-200/80">
                          <span className="text-slate-500 block text-[10px]">Total Bill</span>
                          <b className="text-slate-950">₹{billTotal.toLocaleString("en-IN")}</b>
                        </div>
                        <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                          <span className="text-emerald-700 block text-[10px]">Paid Now ({saleForm.partialMode})</span>
                          <b className="text-emerald-800">₹{Math.min(billTotal, paidNow).toLocaleString("en-IN")}</b>
                        </div>
                        <div className="p-2 rounded-lg bg-amber-100/80 border border-amber-300">
                          <span className="text-amber-900 block text-[10px]">Credit / Udhar Left</span>
                          <b className="text-amber-950">₹{creditLeft.toLocaleString("en-IN")}</b>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Bill Date *</label>
                  <input
                    type="date"
                    value={saleForm.billDate || new Date().toISOString().split("T")[0]}
                    onChange={(e) => setSaleForm({ ...saleForm, billDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Due Date (Udhar Kab Milega)" : "Due Date"}
                  </label>
                  <input
                    type="date"
                    value={saleForm.dueDate}
                    onChange={(e) => setSaleForm({ ...saleForm, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              {!isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAdvServiceBilling((v) => !v)}
                    className="w-full flex items-center justify-between text-left text-[11px] font-bold text-slate-700 hover:text-slate-950 transition"
                  >
                    <span>
                      + Optional: Bill Type (RA / AMC), Security Holdback or Client Tax (TDS)
                    </span>
                    <span className="text-indigo-700 shrink-0 ml-2">
                      {showAdvServiceBilling ? "Hide" : "Customize"}
                    </span>
                  </button>
                  {showAdvServiceBilling && (
                    <div className="pt-2 border-t border-slate-200/80 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Bill Type</label>
                          <ModernSelect
                            value={raBillType}
                            onChange={(e) =>
                              setRaBillType(e.target.value as "tax_invoice" | "ra_bill" | "milestone" | "amc")
                            }
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            <option value="tax_invoice">Standard Client Bill</option>
                            <option value="ra_bill">Progress Bill (RA)</option>
                            <option value="milestone">Stage / Milestone Bill</option>
                            <option value="amc">Monthly Maintenance (AMC)</option>
                          </ModernSelect>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Security Holdback</label>
                          <ModernSelect
                            value={raRetentionPct}
                            onChange={(e) => setRaRetentionPct(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            <option value="0">0% No Holdback</option>
                            <option value="5">5% Retention Holdback</option>
                            <option value="10">10% Retention Holdback</option>
                          </ModernSelect>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Client Tax Cut (TDS)</label>
                          <ModernSelect
                            value={raTdsPct}
                            onChange={(e) => setRaTdsPct(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            <option value="0">0% None</option>
                            <option value="1">1% Individual (194C)</option>
                            <option value="2">2% Contractor (194C)</option>
                            <option value="10">10% Fees (194J)</option>
                          </ModernSelect>
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Work Details / Note (Optional)</label>
                        <input
                          type="text"
                          placeholder="e.g. Monthly Maintenance, Interior Finishing Stage 2"
                          value={raWorkDesc}
                          onChange={(e) => setRaWorkDesc(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      {Number(saleForm.amount) > 0 && (() => {
                        const base = Number(saleForm.amount) || 0;
                        const gst = Math.round(base * 0.18);
                        const gross = base + gst;
                        const retAmt = Math.round((base * (Number(raRetentionPct) || 0)) / 100);
                        const tdsAmt = Math.round((base * (Number(raTdsPct) || 0)) / 100);
                        const netRec = Math.max(0, gross - retAmt - tdsAmt);
                        return (
                          <div className="pt-2 border-t border-slate-200 grid grid-cols-3 gap-2 text-[11px]">
                            <div>
                              <span className="text-slate-500 block">Holdback</span>
                              <b className="text-amber-700">-₹{retAmt.toLocaleString("en-IN")}</b>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Tax Cut (TDS)</span>
                              <b className="text-slate-700">-₹{tdsAmt.toLocaleString("en-IN")}</b>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-500 block">You Receive</span>
                              <b className="text-emerald-700">₹{netRec.toLocaleString("en-IN")}</b>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
                >
                  Create Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Purchase Order Modal moved to dedicated PurchaseStockModal component */}
      {false && (() => {
        const isProductAcc = data.businessProfile?.accountType === "product_based";
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-950 text-base">
                  {isProductAcc
                    ? isSimpleMode
                      ? "New Stock Purchase (Maal Kharid Bill)"
                      : "Create Stock Purchase Order (PO)"
                    : "Create Purchase Order (PO)"}
                </h3>
                <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) =>
                  handleCreatePurchase(e, {
                    itemId: poRestockItemId ? Number(poRestockItemId) : undefined,
                    qty: poRestockQty ? Number(poRestockQty) : undefined,
                    autoRestock: poAutoRestock && Boolean(poRestockItemId),
                  })
                }
                className="mt-4 space-y-3.5 text-xs"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">PO Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="PO-2026-081"
                      value={purchaseForm.poNumber}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, poNumber: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <CustomSelect
                    label={isProductAcc ? "Receiving Shop / Warehouse" : !isSimpleMode ? "Receiving Site / Storehouse" : "Assign to Site"}
                    value={purchaseForm.siteId}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, siteId: e.target.value })}
                    options={
                      isProductAcc
                        ? [
                          ...((data.shops || []).length === 0 && (data.warehouses || []).length === 0
                            ? [{ value: "1", label: "Main Shop / Godown" }]
                            : []),
                          ...(data.shops || []).map((s) => ({ value: s.id, label: `Shop: ${s.name}` })),
                          ...(data.warehouses || []).map((w) => ({ value: w.id, label: `Warehouse: ${w.name}` })),
                        ]
                        : [
                          ...(data.sites.length === 0 && (data.warehouses || []).length === 0
                            ? [{ value: "1", label: "Main Site" }]
                            : []),
                          ...data.sites.map((s) => ({ value: s.id, label: `Site: ${s.name}` })),
                          ...(!isSimpleMode
                            ? (data.warehouses || []).map((w) => ({
                              value: `wh:${w.id}`,
                              label: `Storehouse: ${w.name}`,
                            }))
                            : []),
                        ]
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {isProductAcc ? "Supplier Name *" : "Vendor Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      list="dammerz-vendors-datalist"
                      placeholder={isProductAcc ? "e.g. Balaji Wholesale Traders" : "e.g. Shree Ji Steel Corp"}
                      value={purchaseForm.vendorName}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = data.vendors.find(
                          (v) => v.name.toLowerCase() === val.trim().toLowerCase()
                        );
                        setPurchaseForm({
                          ...purchaseForm,
                          vendorName: val,
                          ...(matched?.gstin ? { vendorGstin: matched.gstin } : {}),
                        });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {isProductAcc ? "Supplier GSTIN" : "Vendor GSTIN"}
                    </label>
                    <input
                      type="text"
                      placeholder="07AAACS1234F1Z5"
                      value={purchaseForm.vendorGstin}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, vendorGstin: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                {data.inventory.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                        Link Stock Item (Auto-Restock Inventory)
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={poAutoRestock}
                          onChange={(e) => setPoAutoRestock(e.target.checked)}
                          className="rounded border-amber-300"
                        />
                        <span>Auto-add on Delivery</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <ModernSelect
                          value={poRestockItemId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setPoRestockItemId(id);
                            const picked = data.inventory.find((i) => String(i.id) === id);
                            const q = Number(poRestockQty) || 10;
                            if (picked) {
                              if (!poRestockQty) setPoRestockQty(String(q));
                              setPurchaseForm((prev) => ({
                                ...prev,
                                itemsSummary: prev.itemsSummary || `${q} ${picked.unit} ${picked.name}`,
                                totalAmount: prev.totalAmount || String(Math.round(q * picked.unitCost)),
                              }));
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold focus:outline-none"
                        >
                          <option value="">-- Optional: Pick Stock Item to Restock --</option>
                          {data.inventory.map((item) => (
                            <option key={item.id} value={String(item.id)}>
                              {item.name} ({item.currentStock} {item.unit} in stock)
                            </option>
                          ))}
                        </ModernSelect>
                      </div>
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={poRestockQty}
                        onChange={(e) => {
                          const qStr = e.target.value;
                          setPoRestockQty(qStr);
                          const q = Number(qStr) || 0;
                          const picked = data.inventory.find((i) => String(i.id) === poRestockItemId);
                          if (picked && q > 0) {
                            setPurchaseForm((prev) => ({
                              ...prev,
                              itemsSummary: `${q} ${picked.unit} ${picked.name}`,
                              totalAmount: String(Math.round(q * picked.unitCost)),
                            }));
                          }
                        }}
                        className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isProductAcc ? "Items Purchased *" : "Items / Materials Summary *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isProductAcc ? "e.g. 50 Bags Cement + 20 Boxes Nails" : "e.g. 25 Tons Fe550D TMT Steel 16mm"}
                    value={purchaseForm.itemsSummary}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, itemsSummary: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Total Amount (INR) *</label>
                    <input
                      type="number"
                      required
                      placeholder={isProductAcc ? "45000" : "1650000"}
                      value={purchaseForm.totalAmount}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, totalAmount: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <CustomSelect
                    label="Delivery Status"
                    value={purchaseForm.deliveryStatus}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, deliveryStatus: e.target.value as "ordered" | "in_transit" | "delivered" })}
                    options={[
                      { value: "ordered", label: "Ordered" },
                      { value: "in_transit", label: "In Transit" },
                      { value: "delivered", label: isProductAcc ? "Delivered (Add to Stock)" : "Delivered to Site" },
                    ]}
                  />
                  <CustomSelect
                    label="Payment Status"
                    value={purchaseForm.paymentStatus}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentStatus: e.target.value as "paid" | "pending" | "advance_paid" })}
                    options={[
                      { value: "pending", label: "Pending" },
                      { value: "advance_paid", label: "Advance Paid" },
                      { value: "paid", label: "Paid" },
                    ]}
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen("none")}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                  >
                    {isProductAcc && isSimpleMode ? "Save Purchase Bill" : "Issue PO"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Add Staff / Worker Modal */}
      {modalOpen === "staff" && (() => {
        const isProductAcc = data.businessProfile?.accountType === "product_based";
        const staffLocations = isProductAcc
          ? [
            ...(data.shops || []).map((s) => ({ value: s.id, label: `${s.name} (Branch)` })),
            ...(data.warehouses || []).map((w) => ({
              value: w.id,
              label: `${w.name} (${isSimpleMode ? "Godown" : "Warehouse"})`,
            })),
          ]
          : data.sites.map((s) => ({ value: s.id, label: s.name }));

        const buildOnboardingOpts = (): StaffOnboardingSubmitOpts => ({
          employeeCode: empCode.trim() || undefined,
          joiningDate: empJoinDate || undefined,
          email: empEmail.trim() || undefined,
          emergencyPhone: empEmergency.trim() || undefined,
          department: empDept.trim() || undefined,
          reportingTo: empManager.trim() || undefined,
          idProofType: empIdType,
          idProofLast4: empIdLast4.trim() || undefined,
          panNumber: empPan.trim().toUpperCase() || undefined,
          bankAccount: empBank.trim() || undefined,
          ifscCode: empIfsc.trim().toUpperCase() || undefined,
          pfUan: empUan.trim() || undefined,
          onboardingChecklist: {
            idVerified: empCheckId || Boolean(empIdLast4.trim()),
            bankKycAdded: Boolean(empBank.trim() || empPan.trim()),
            siteInductionDone: empCheckInduction,
            safetyGearIssued: empCheckSafety,
            crmLoginGranted: Boolean(empGrantLogin && empLoginUser.trim() && empLoginPass.trim()),
          },
          grantCrmLogin: empGrantLogin && userRole === "owner",
          loginUsername: empLoginUser.trim() || undefined,
          loginPassword: empLoginPass.trim() || undefined,
          loginRole: empLoginRole,
        });

        const suggestEmailSlug = (raw: string) =>
          raw
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/(^\.|\.$)/g, "");

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode
                      ? "Onboard Staff / Worker (Kaamgar)"
                      : "Employee Onboarding Wizard"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {staffStep === 1
                      ? "Step 1 of 3 — Role, Assignment & Compensation"
                      : staffStep === 2
                        ? "Step 2 of 3 — Contact, KYC, Bank & Readiness Checklist"
                        : "Step 3 of 3 — Business Management Application Access & Welcome Credentials"}
                  </p>
                </div>
                <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 3-Step Interactive Progress Bar */}
              <div className="grid grid-cols-3 gap-1.5 mt-3 text-[11px] font-bold">
                {(
                  [
                    [1, "1. Role & Pay"],
                    [2, "2. KYC & Bank"],
                    [3, "3. Portal Access"],
                  ] as const
                ).map(([stepNum, stepLbl]) => (
                  <button
                    key={stepNum}
                    type="button"
                    onClick={() => setStaffStep(stepNum)}
                    className={`py-1.5 px-2 rounded-xl border transition text-center cursor-pointer ${staffStep === stepNum
                      ? "bg-slate-900 text-white border-slate-900"
                      : staffStep > stepNum
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                      }`}
                  >
                    {stepLbl}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => handleCreateStaff(e, buildOnboardingOpts())}
                className="mt-4 space-y-3.5 text-xs"
              >
                {staffStep === 1 && (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1.5">
                          {isProductAcc ? "Employee Full Name *" : "Employee / Crew Name *"}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={
                            isProductAcc
                              ? "e.g. Suresh Verma"
                              : "e.g. Rohit Kumar / Rameshwar Masons Gang"
                          }
                          value={staffForm.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStaffForm({ ...staffForm, name: val });
                            if (!empLoginUser) {
                              const slug = suggestEmailSlug(val);
                              if (slug) setEmpLoginUser(`${slug}@dammerz.in`);
                            }
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">Employee ID</label>
                        <input
                          type="text"
                          value={empCode}
                          onChange={(e) => setEmpCode(e.target.value.toUpperCase())}
                          placeholder="EMP-101"
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <CustomSelect
                        label={isProductAcc ? (isSimpleMode ? "Assigned Branch / Godown" : "Assigned Branch / Warehouse") : "Assigned Project Site"}
                        value={staffForm.siteId}
                        onChange={(e) => setStaffForm({ ...staffForm, siteId: e.target.value })}
                        options={[
                          ...(staffLocations.length === 0
                            ? [{ value: "1", label: data.businessProfile?.companyName || (isProductAcc ? "Main Branch" : "Main Site") }]
                            : []),
                          ...staffLocations,
                        ]}
                      />
                      <CustomSelect
                        label="Employment Type"
                        value={staffForm.roleType}
                        onChange={(e) => {
                          const nextRole = e.target.value as "monthly_staff" | "daily_labor" | "contractor_team";
                          const nextSalaryType =
                            isSimpleMode && staffForm.salaryType === "theka"
                              ? "theka"
                              : nextRole === "monthly_staff"
                                ? "monthly"
                                : "daily_wage";
                          setStaffForm({
                            ...staffForm,
                            roleType: nextRole,
                            salaryType: nextSalaryType,
                            dailyWage: nextRole === "monthly_staff" ? "" : staffForm.dailyWage,
                            monthlySalary: nextRole === "monthly_staff" ? staffForm.monthlySalary : "",
                          });
                        }}
                        options={
                          isProductAcc
                            ? [
                              { value: "monthly_staff", label: isSimpleMode ? "Monthly Staff / Counter" : "Monthly Salaried Staff" },
                              { value: "daily_labor", label: isSimpleMode ? "Daily Wage / Helper (Dihadi)" : "Daily Wage Helper / Loader" },
                              { value: "contractor_team", label: "Factory / Delivery Team" },
                            ]
                            : [
                              { value: "monthly_staff", label: "Monthly Engineer / Salaried Staff" },
                              { value: "daily_labor", label: "Daily Wage Labor" },
                              { value: "contractor_team", label: "Subcontractor Gang" },
                            ]
                        }
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">
                          {isProductAcc ? "Role / Work" : "Trade / Designation"}
                        </label>
                        <input
                          type="text"
                          placeholder={isProductAcc ? "Salesman, Storekeeper" : "Site Engineer, Mason"}
                          value={staffForm.trade}
                          onChange={(e) => setStaffForm({ ...staffForm, trade: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">Department</label>
                        <input
                          type="text"
                          value={empDept}
                          onChange={(e) => setEmpDept(e.target.value)}
                          placeholder="Site Execution"
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1.5">Joining Date</label>
                        <input
                          type="date"
                          value={empJoinDate}
                          onChange={(e) => setEmpJoinDate(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5">
                      {isSimpleMode && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                            Salary Type (Tankhwah Ka Tarika)
                          </label>
                          <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() =>
                                setStaffForm({
                                  ...staffForm,
                                  salaryType: "daily_wage",
                                  roleType: staffForm.roleType === "monthly_staff" ? "daily_labor" : staffForm.roleType,
                                  monthlySalary: "",
                                })
                              }
                              className={`py-1.5 px-2 rounded-lg transition cursor-pointer ${staffForm.salaryType === "daily_wage"
                                ? "bg-slate-900 text-white shadow-2xs"
                                : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                              Daily (Dihadi)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStaffForm({
                                  ...staffForm,
                                  salaryType: "monthly",
                                  roleType: "monthly_staff",
                                  dailyWage: "",
                                })
                              }
                              className={`py-1.5 px-2 rounded-lg transition cursor-pointer ${staffForm.salaryType === "monthly"
                                ? "bg-slate-900 text-white shadow-2xs"
                                : "text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                              Monthly (Mahina)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStaffForm({
                                  ...staffForm,
                                  salaryType: "theka",
                                  roleType: "contractor_team",
                                  dailyWage: "",
                                  monthlySalary: "",
                                })
                              }
                              className={`py-1.5 px-2 rounded-lg transition cursor-pointer ${staffForm.salaryType === "theka"
                                ? "bg-indigo-600 text-white shadow-2xs"
                                : "text-indigo-700 hover:bg-indigo-50"
                                }`}
                            >
                              Theka (Custom ₹)
                            </button>
                          </div>
                        </div>
                      )}

                      {isSimpleMode && staffForm.salaryType === "theka" ? (
                        <div className="space-y-2.5">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              {isSimpleMode
                                ? "Work / Theka Name (Jaise: 5 Sofe ka Theka)"
                                : "Project / Contract Work Description"}
                            </label>
                            <input
                              type="text"
                              placeholder={
                                isSimpleMode
                                  ? "e.g. 5 Sofe ka Theka, Gate Painting"
                                  : "e.g. Lobby False Ceiling Contract, 5 Sofas"
                              }
                              value={staffForm.thekaTitle}
                              onChange={(e) => setStaffForm({ ...staffForm, thekaTitle: e.target.value })}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <label className="font-semibold text-slate-700">
                                {isSimpleMode ? "First Theka Amount (₹) (Optional)" : "Custom Project Payout (INR)"}
                              </label>
                              {Number(staffForm.thekaAmount) > 0 && (
                                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                                  Fixed ₹{Number(staffForm.thekaAmount).toLocaleString("en-IN")} · No Auto-PF
                                </span>
                              )}
                            </div>
                            <input
                              type="number"
                              min="0"
                              placeholder="e.g. 12000 (or leave blank & add later)"
                              value={staffForm.thekaAmount}
                              onChange={(e) =>
                                setStaffForm({
                                  ...staffForm,
                                  thekaAmount: e.target.value,
                                  dailyWage: "",
                                  monthlySalary: "",
                                })
                              }
                              className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                            <p className="text-[10.5px] text-slate-500 mt-1">
                              {isSimpleMode
                                ? "Ek baar worker add karein — baad mein usi worker par '+ New Theka' se naya kaam, uska payment aur kharch history date ke saath track karein."
                                : "You can add additional project payouts or advances anytime from the attendance panel."}
                            </p>
                          </div>
                        </div>
                      ) : (isSimpleMode ? staffForm.salaryType === "monthly" : staffForm.roleType === "monthly_staff") ? (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label className="font-semibold text-slate-700">Monthly Salary (INR) *</label>
                            {Number(staffForm.monthlySalary) > 0 && (
                              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                                ≈ ₹{Math.round(Number(staffForm.monthlySalary) / 30).toLocaleString("en-IN")}/day · 12% PF auto-applied
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="1"
                            required
                            placeholder={isProductAcc ? "e.g. 22000" : "e.g. 45000"}
                            value={staffForm.monthlySalary}
                            onChange={(e) => setStaffForm({ ...staffForm, monthlySalary: e.target.value, dailyWage: "" })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <label className="font-semibold text-slate-700">Daily Wage Rate (INR) *</label>
                            {Number(staffForm.dailyWage) > 0 && (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                ≈ ₹{(Number(staffForm.dailyWage) * 26).toLocaleString("en-IN")} / 26 days
                              </span>
                            )}
                          </div>
                          <input
                            type="number"
                            min="1"
                            required
                            placeholder={isProductAcc ? "e.g. 550" : "e.g. 750"}
                            value={staffForm.dailyWage}
                            onChange={(e) => setStaffForm({ ...staffForm, dailyWage: e.target.value, monthlySalary: "" })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {staffStep === 2 && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Phone / WhatsApp Number</label>
                        <input
                          type="text"
                          placeholder="+91 98110 00000"
                          value={staffForm.phone}
                          onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Work Email (Optional)</label>
                        <input
                          type="email"
                          placeholder="employee@company.in"
                          value={empEmail}
                          onChange={(e) => {
                            setEmpEmail(e.target.value);
                            if (e.target.value.includes("@")) setEmpLoginUser(e.target.value);
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                        <input
                          type="text"
                          placeholder="Name & Phone"
                          value={empEmergency}
                          onChange={(e) => setEmpEmergency(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Reporting Manager</label>
                        <input
                          type="text"
                          placeholder="e.g. Vikram Malhotra"
                          value={empManager}
                          onChange={(e) => setEmpManager(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">ID Proof Type</label>
                        <ModernSelect
                          value={empIdType}
                          onChange={(e) => setEmpIdType(e.target.value as typeof empIdType)}
                          className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                        >
                          <option value="Aadhaar">Aadhaar Card</option>
                          <option value="PAN">PAN Card</option>
                          <option value="Voter ID">Voter ID</option>
                          <option value="Driving License">Driving License</option>
                        </ModernSelect>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">ID Last 4 / Ref</label>
                        <input
                          type="text"
                          maxLength={12}
                          placeholder="e.g. 4829"
                          value={empIdLast4}
                          onChange={(e) => setEmpIdLast4(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">PAN Number</label>
                        <input
                          type="text"
                          placeholder="ABCDE1234F"
                          value={empPan}
                          onChange={(e) => setEmpPan(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Bank A/C / UPI</label>
                        <input
                          type="text"
                          placeholder="A/C or UPI ID"
                          value={empBank}
                          onChange={(e) => setEmpBank(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">IFSC Code</label>
                        <input
                          type="text"
                          placeholder="HDFC0001234"
                          value={empIfsc}
                          onChange={(e) => setEmpIfsc(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">PF UAN (Opt.)</label>
                        <input
                          type="text"
                          placeholder="1009XXXX"
                          value={empUan}
                          onChange={(e) => setEmpUan(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 block">Onboarding Checklist</span>
                      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-700">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={empCheckId}
                            onChange={(e) => setEmpCheckId(e.target.checked)}
                            className="rounded"
                          />
                          <span>ID Proof Verified</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={empCheckInduction}
                            onChange={(e) => setEmpCheckInduction(e.target.checked)}
                            className="rounded"
                          />
                          <span>Site / Role Induction Done</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={empCheckSafety}
                            onChange={(e) => setEmpCheckSafety(e.target.checked)}
                            className="rounded"
                          />
                          <span>Safety PPE / Toolkit Issued</span>
                        </label>
                      </div>
                    </div>
                  </>
                )}

                {staffStep === 3 && (
                  <div className="space-y-3">
                    {userRole !== "owner" ? (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                        Only the workspace <b>Owner</b> can grant portal logins. You can still save the employee&apos;s onboarding record now, and the Owner can enable portal access anytime from <b>Team Logins</b>.
                      </div>
                    ) : (
                      <>
                        <label className="flex items-center justify-between p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 cursor-pointer">
                          <div>
                            <span className="font-bold text-indigo-950 block">
                              Also create Portal Login for {staffForm.name || "this employee"}
                            </span>
                            <span className="text-[11px] text-indigo-700">
                              Lets engineers, managers, or supervisors sign in to submit DPRs, attendance &amp; site updates.
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={empGrantLogin}
                            onChange={(e) => setEmpGrantLogin(e.target.checked)}
                            className="w-4 h-4 rounded"
                          />
                        </label>

                        {empGrantLogin && (
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block font-semibold text-slate-700 mb-1">Portal Role</label>
                                <ModernSelect
                                  value={empLoginRole}
                                  onChange={(e) => setEmpLoginRole(e.target.value as UserRole)}
                                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                                >
                                  <option value="site_engineer">Site Engineer (Restricted)</option>
                                  <option value="supervisor">Supervisor (Restricted)</option>
                                  <option value="project_manager">Project Manager (Restricted)</option>
                                  <option value="manager">Manager (Restricted)</option>
                                </ModernSelect>
                              </div>
                              <div>
                                <label className="block font-semibold text-slate-700 mb-1">Username / Email *</label>
                                <input
                                  type="text"
                                  required={empGrantLogin}
                                  value={empLoginUser}
                                  onChange={(e) => setEmpLoginUser(e.target.value)}
                                  placeholder="name@company.in"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="font-semibold text-slate-700">Temporary Password *</label>
                                <button
                                  type="button"
                                  onClick={() => setEmpLoginPass(`Dmr@${Math.floor(1000 + Math.random() * 9000)}`)}
                                  className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                                >
                                  Generate New
                                </button>
                              </div>
                              <input
                                type="text"
                                required={empGrantLogin}
                                value={empLoginPass}
                                onChange={(e) => setEmpLoginPass(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {staffStep > 1 && (
                      <button
                        type="button"
                        onClick={() => setStaffStep((s) => (s === 3 ? 2 : 1))}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                      >
                        ← Back
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalOpen("none")}
                      className="px-3.5 py-2 rounded-xl text-slate-500 hover:bg-slate-50 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {staffStep < 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!staffForm.name.trim()) return;
                          setStaffStep((s) => (s === 1 ? 2 : 3));
                        }}
                        className="px-3.5 py-2 rounded-xl border border-slate-900 text-slate-900 hover:bg-slate-50 font-bold cursor-pointer"
                      >
                        Next Step →
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 shadow-sm cursor-pointer"
                    >
                      {staffStep === 1
                        ? "Quick Save Employee"
                        : empGrantLogin && userRole === "owner"
                          ? "Complete Onboarding + Create Login"
                          : "Complete Onboarding"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Add Vendor Modal */}
      {modalOpen === "vendor" && (() => {
        const isProductAcc = data.businessProfile?.accountType === "product_based";
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-950 text-base">
                  {isProductAcc
                    ? isSimpleMode
                      ? "Add Supplier / Wholesaler (Party)"
                      : "Add Product Supplier / Distributor"
                    : "Add Material Vendor / Supplier"}
                </h3>
                <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateVendor} className="mt-4 space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Company / Firm Name *</label>
                    <input
                      type="text"
                      required
                      placeholder={isProductAcc ? "e.g. Agarwal Wholesale Distributors" : "e.g. ACC ReadyMix Concrete Hub"}
                      value={vendorForm.name}
                      onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Contact Person</label>
                    <input
                      type="text"
                      placeholder="e.g. Sandeep Tyagi"
                      value={vendorForm.contactPerson}
                      onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Phone *</label>
                    <input
                      type="text"
                      required
                      placeholder="+91 98188 00000"
                      value={vendorForm.phone}
                      onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">GSTIN</label>
                    <input
                      type="text"
                      placeholder="09BBBCK8765L1Z8"
                      value={vendorForm.gstin}
                      onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <CustomSelect
                    label="Category"
                    value={vendorForm.category}
                    onChange={(e) => setVendorForm({ ...vendorForm, category: e.target.value })}
                    options={
                      isProductAcc
                        ? [
                          { value: "General Wholesale & Distributors", label: "General Wholesale & Distributors" },
                          { value: "FMCG & Kirana Wholesale", label: "FMCG & Kirana Wholesale" },
                          { value: "Hardware, Tools & Supplies", label: "Hardware, Tools & Supplies" },
                          { value: "Electronics & Electricals", label: "Electronics & Electricals" },
                          { value: "Raw Materials & Packaging", label: "Raw Materials & Packaging" },
                          { value: "Textiles & Apparels", label: "Textiles & Apparels" },
                          { value: "Pharma & Chemicals", label: "Pharma & Chemicals" },
                        ]
                        : [
                          { value: "TMT Steel & Iron", label: "TMT Steel & Iron" },
                          { value: "Cement & Clinker", label: "Cement & Clinker" },
                          { value: "Ready Mix Concrete (RMC)", label: "Ready Mix Concrete (RMC)" },
                          { value: "Aggregates, Sand & Stone", label: "Aggregates, Sand & Stone" },
                          { value: "Scaffolding & Shuttering", label: "Scaffolding & Shuttering" },
                          { value: "Heavy Machinery & Cranes", label: "Heavy Machinery & Cranes" },
                        ]
                    }
                  />
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">City / Region</label>
                    <input
                      type="text"
                      placeholder="e.g. Delhi / Jaipur"
                      value={vendorForm.city}
                      onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen("none")}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                  >
                    {isProductAcc ? "Save Supplier" : "Save Vendor"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Add Tender Modal */}
      {modalOpen === "tender" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Track New Infrastructure Tender</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTender} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Tender Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Civil Construction of Elevated Flyover & Drainage"
                  value={tenderForm.title}
                  onChange={(e) => setTenderForm({ ...tenderForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Tender Reference # *</label>
                  <input
                    type="text"
                    required
                    placeholder="NHAI/DEL/2026/09"
                    value={tenderForm.tenderNumber}
                    onChange={(e) => setTenderForm({ ...tenderForm, tenderNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Issuing Authority</label>
                  <input
                    type="text"
                    placeholder="NHAI, CPWD, PWD, Municipal Corp"
                    value={tenderForm.authority}
                    onChange={(e) => setTenderForm({ ...tenderForm, authority: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Estimated Value (INR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="45000000"
                    value={tenderForm.estimatedValue}
                    onChange={(e) => setTenderForm({ ...tenderForm, estimatedValue: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">EMD Amount (INR)</label>
                  <input
                    type="number"
                    placeholder="900000"
                    value={tenderForm.emdAmount}
                    onChange={(e) => setTenderForm({ ...tenderForm, emdAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Submission Deadline</label>
                  <input
                    type="date"
                    value={tenderForm.deadline}
                    onChange={(e) => setTenderForm({ ...tenderForm, deadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label="Status"
                  value={tenderForm.status}
                  onChange={(e) => setTenderForm({ ...tenderForm, status: e.target.value as "draft" | "submitted" | "technical_eval" | "awarded" | "rejected" })}
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "submitted", label: "Submitted" },
                    { value: "technical_eval", label: "Technical Evaluation" },
                    { value: "awarded", label: "Awarded" },
                    { value: "rejected", label: "Rejected" },
                  ]}
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Track Tender
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Daily Progress Report (DPR) Modal */}
      {modalOpen === "dpr" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Submit Daily Progress Report (DPR)</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateDpr} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Site *"
                  value={dprForm.siteId}
                  onChange={(e) => setDprForm({ ...dprForm, siteId: e.target.value })}
                  options={[
                    ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                    ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={dprForm.date}
                    onChange={(e) => setDprForm({ ...dprForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Active Labor Count</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 45"
                    value={dprForm.laborCount}
                    onChange={(e) => setDprForm({ ...dprForm, laborCount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Active Machinery</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 JCB, 2 Concrete Mixers"
                    value={dprForm.machineryActive}
                    onChange={(e) => setDprForm({ ...dprForm, machineryActive: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              {!isSimpleMode && data.businessProfile?.accountType !== "product_based" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Weather / Shift</label>
                    <ModernSelect
                      value={dprForm.weather}
                      onChange={(e) => setDprForm({ ...dprForm, weather: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="Clear / 28°C">Clear / 28°C</option>
                      <option value="Sunny / Hot (36°C)">Sunny / Hot (36°C)</option>
                      <option value="Cloudy / Humid">Cloudy / Humid</option>
                      <option value="Light Rain / Wet">Light Rain / Wet</option>
                      <option value="Heavy Rain / Halted">Heavy Rain / Halted</option>
                      <option value="Night Shift">Night Shift</option>
                    </ModernSelect>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">Logged By (Engineer)</label>
                    <input
                      type="text"
                      placeholder="e.g. Er. Rahul Verma"
                      value={dprForm.engineerName}
                      onChange={(e) => setDprForm({ ...dprForm, engineerName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Work Completed Today *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. 4th floor column shuttering finished, ready for concrete pour tomorrow morning."
                  value={dprForm.workCompleted}
                  onChange={(e) => setDprForm({ ...dprForm, workCompleted: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Blockers / Delays (if any)</label>
                <input
                  type="text"
                  placeholder="e.g. Minor waterlogging near Gate 2, resolved by 11 AM"
                  value={dprForm.blockers}
                  onChange={(e) => setDprForm({ ...dprForm, blockers: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save DPR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD BRANCH, SHOP OR MANUFACTURING UNIT */}
      {modalOpen === "shop" && (() => {
        const selectedBranchMeta = getBranchMeta(shopForm.branchType);
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${selectedBranchMeta.isManufacturing ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-emerald-50 border-emerald-200 text-emerald-600"}`}>
                    {shopForm.branchType === "manufacturing_unit" ? (
                      <Factory className="w-4 h-4" />
                    ) : shopForm.branchType === "workshop_assembly" ? (
                      <Wrench className="w-4 h-4" />
                    ) : shopForm.branchType === "wholesale_depot" ? (
                      <Warehouse className="w-4 h-4" />
                    ) : (
                      <Store className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-950 text-base">
                      {shopForm.editingId ? "Edit Branch / Manufacturing Unit" : "Add Branch, Shop or Manufacturing Unit"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Choose Retail Shop, Showroom, Factory Plant, Workshop, or Wholesale Depot
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShopForm((prev) => ({ ...prev, editingId: null }));
                    setModalOpen("none");
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateShop} className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Branch / Unit Type *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BRANCH_TYPE_OPTIONS.map((opt) => {
                      const active = (shopForm.branchType || "retail_shop") === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setShopForm({ ...shopForm, branchType: opt.value })}
                          className={`p-2.5 rounded-xl border text-left transition ${active
                            ? opt.isManufacturing
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                              : "border-emerald-700 bg-emerald-700 text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                        >
                          <div className="font-bold text-[11px] leading-tight">{opt.shortLabel}</div>
                          <div className={`text-[10px] mt-0.5 leading-tight ${active ? "text-white/85" : "text-slate-400"}`}>
                            {opt.codePrefix}-Series
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {selectedBranchMeta.isManufacturing ? "Plant / Unit Name *" : "Branch / Shop Name *"}
                    </label>
                    <input
                      required
                      type="text"
                      placeholder={selectedBranchMeta.namePlaceholder}
                      value={shopForm.name}
                      onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Branch / Unit Code</label>
                    <input
                      type="text"
                      placeholder={`e.g. ${selectedBranchMeta.codePrefix}-01`}
                      value={shopForm.code}
                      onChange={(e) => setShopForm({ ...shopForm, code: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {selectedBranchMeta.isManufacturing ? "Industrial Area / Address" : "Market / Road Location"}
                    </label>
                    <input
                      type="text"
                      placeholder={selectedBranchMeta.locationPlaceholder}
                      value={shopForm.location}
                      onChange={(e) => setShopForm({ ...shopForm, location: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Gurugram"
                      value={shopForm.city}
                      onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">{selectedBranchMeta.managerLabel}</label>
                    <input
                      type="text"
                      placeholder="e.g. Rajesh Verma"
                      value={shopForm.managerName}
                      onChange={(e) => setShopForm({ ...shopForm, managerName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      placeholder="+91 98110 22334"
                      value={shopForm.phone}
                      onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {selectedBranchMeta.isManufacturing ? "Monthly Target Production / Output Value (INR)" : "Monthly Target Turnover (INR)"}
                  </label>
                  <input
                    type="number"
                    placeholder="2500000"
                    value={shopForm.monthlyTurnover}
                    onChange={(e) => setShopForm({ ...shopForm, monthlyTurnover: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShopForm((prev) => ({ ...prev, editingId: null }));
                      setModalOpen("none");
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-4 py-2 rounded-xl text-white font-semibold shadow-sm ${selectedBranchMeta.isManufacturing
                      ? "bg-indigo-600 hover:bg-indigo-700"
                      : "bg-slate-900 hover:bg-slate-800"
                      }`}
                  >
                    {shopForm.editingId ? "Update" : "Save"} {selectedBranchMeta.shortLabel}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL: NEW CUSTOMER ORDER (DELIVERY & FULFILLMENT) */}
      {modalOpen === "customer_order" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode ? "New Customer Order" : "Create Customer Sales Order"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Track order from New → Packed → Dispatched → Delivered
                  </p>
                </div>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => handleCreateCustomerOrder(e, orderCart.length > 0 ? orderCart : undefined)}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fulfilling Shop / Warehouse</label>
                  <ModernSelect
                    value={
                      orderForm.shopId ||
                      (data.shops?.[0]?.id
                        ? String(data.shops[0].id)
                        : data.warehouses?.[0]?.id
                          ? String(data.warehouses[0].id)
                          : "")
                    }
                    onChange={(e) => setOrderForm({ ...orderForm, shopId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {(data.shops || []).map((s) => (
                      <option key={`ord-sh-${s.id}`} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                    {(data.warehouses || []).map((w) => (
                      <option key={`ord-wh-${w.id}`} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                    {(data.shops || []).length === 0 && (data.warehouses || []).length === 0 && (
                      <option value="1">Main Store / Warehouse</option>
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Source</label>
                  <ModernSelect
                    value={orderForm.channel}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        channel: e.target.value as "Walk-In" | "WhatsApp" | "Phone Call" | "Counter",
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="WhatsApp">WhatsApp Order</option>
                    <option value="Phone Call">Phone Call</option>
                    <option value="Counter">Counter Booking</option>
                    <option value="Walk-In">Walk-In</option>
                  </ModernSelect>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    required
                    type="text"
                    list="dammerz-customer-list"
                    placeholder="e.g. Suresh Gupta"
                    value={orderForm.customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const known = findKnownBuyer(val);
                      setOrderForm((prev) => ({
                        ...prev,
                        customerName: val,
                        customerBusinessName: prev.customerBusinessName || known?.businessName || "",
                        customerPhone: prev.customerPhone || known?.phone || "",
                        deliveryAddress: prev.deliveryAddress || known?.address || "",
                        customerGstin: prev.customerGstin || known?.gstin || "",
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98100 00000"
                    value={orderForm.customerPhone}
                    onChange={(e) => setOrderForm({ ...orderForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Buyer Business / Shop Name (Dukaan)" : "Buyer Business / Firm Name"}
                  </label>
                  <input
                    type="text"
                    placeholder="Optional for personal orders"
                    value={orderForm.customerBusinessName}
                    onChange={(e) => setOrderForm({ ...orderForm, customerBusinessName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Buyer GSTIN (Optional)</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="07AABCU9603R1ZM"
                    value={orderForm.customerGstin}
                    onChange={(e) => setOrderForm({ ...orderForm, customerGstin: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Delivery Address / Site Drop</label>
                <input
                  type="text"
                  placeholder="e.g. Plot 21, Sector 45 (or Counter Pickup)"
                  value={orderForm.deliveryAddress}
                  onChange={(e) => setOrderForm({ ...orderForm, deliveryAddress: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {(data.inventory.length > 0 || Boolean(handleQuickAddProduct)) && (
                <InlineBillProductPicker
                  inventory={data.inventory}
                  cart={orderCart}
                  setCart={setOrderCart}
                  selectedItemId={orderForm.inventoryItemId}
                  qtyInput={orderForm.quantity}
                  onQuickAddProduct={handleQuickAddProduct}
                  isSimpleMode={isSimpleMode}
                  accent="indigo"
                  showToast={showToast}
                  rightHeaderSlot={
                    data.inventory.length > 0 ? (
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={orderForm.deductStock}
                          onChange={(e) => setOrderForm({ ...orderForm, deductStock: e.target.checked })}
                          className="rounded border-indigo-300"
                        />
                        <span>Deduct stock</span>
                      </label>
                    ) : null
                  }
                  onSelectionPreview={(itemId, qStr, previewSummary, previewTotal) => {
                    setOrderForm((prev) => ({
                      ...prev,
                      inventoryItemId: itemId,
                      quantity: qStr,
                      itemsSummary: previewSummary || prev.itemsSummary,
                      totalAmount: previewTotal || prev.totalAmount,
                    }));
                  }}
                  onCartSynced={(summary, totalStr) => {
                    setOrderForm((prev) => ({
                      ...prev,
                      inventoryItemId: "",
                      quantity: "",
                      itemsSummary: summary,
                      totalAmount: totalStr,
                    }));
                  }}
                />
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Items Summary *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 50 Bags Cement + 10L White Paint"
                  value={orderForm.itemsSummary}
                  onChange={(e) => setOrderForm({ ...orderForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total (₹) *</label>
                  <input
                    required
                    type="number"
                    placeholder="18500"
                    value={orderForm.totalAmount}
                    onChange={(e) => setOrderForm({ ...orderForm, totalAmount: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment</label>
                  <ModernSelect
                    value={orderForm.paymentStatus}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, paymentStatus: e.target.value as "paid" | "unpaid" | "cod" })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="cod">Cash on Delivery</option>
                    <option value="unpaid">{isSimpleMode ? "Credit (Udhar)" : "Credit Account"}</option>
                    <option value="paid">Paid Advance</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={orderForm.deliveryDate}
                    onChange={(e) => setOrderForm({ ...orderForm, deliveryDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm"
                >
                  Save Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW COUNTER POS BILL */}
      {modalOpen === "pos_bill" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">
                {isSimpleMode ? "New Counter Bill (Bikri Bill)" : "New Counter POS Sale (GST Bill)"}
              </h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => handleCreateShopSale(e, posCart.length > 0 ? posCart : undefined)}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Outlet / Branch</label>
                  <ModernSelect
                    value={
                      posForm.shopId ||
                      (data.shops?.[0]?.id
                        ? String(data.shops[0].id)
                        : data.warehouses?.[0]?.id
                          ? String(data.warehouses[0].id)
                          : "1")
                    }
                    onChange={(e) => setPosForm({ ...posForm, shopId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {(data.shops || []).map((s) => (
                      <option key={`pos-sh-${s.id}`} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                    {(data.shops || []).length === 0 &&
                      (data.warehouses || []).map((w) => (
                        <option key={`pos-wh-${w.id}`} value={w.id}>
                          {w.name} ({w.code})
                        </option>
                      ))}
                    {(data.shops || []).length === 0 && (data.warehouses || []).length === 0 && (
                      <option value="1">Main Shop / Counter</option>
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bill Date *</label>
                  <input
                    type="date"
                    value={posForm.date || new Date().toISOString().split("T")[0]}
                    onChange={(e) => setPosForm({ ...posForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Customer Name (Kharedar)" : "Customer / Contact Name"}
                  </label>
                  <input
                    type="text"
                    list="dammerz-customer-list"
                    placeholder="e.g. Walk-In / Rajesh Kumar"
                    value={posForm.customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const known = findKnownBuyer(val);
                      setPosForm((prev) => ({
                        ...prev,
                        customerName: val,
                        customerBusinessName: prev.customerBusinessName || known?.businessName || "",
                        customerPhone: prev.customerPhone || known?.phone || "",
                        customerAddress: prev.customerAddress || known?.address || "",
                        customerGstin: prev.customerGstin || known?.gstin || "",
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Buyer Phone (Mobile)" : "Customer Phone"}
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98100 00000"
                    value={posForm.customerPhone}
                    onChange={(e) => setPosForm({ ...posForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">
                    {isSimpleMode
                      ? "Buyer Business, Address & GSTIN (Kharedar Details)"
                      : "Buyer / B2B Party Details (Shown on Printed Bill)"}
                  </span>
                  <span className="text-[10px] text-slate-500">Optional for Walk-In</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder={
                      isSimpleMode
                        ? "Buyer Business / Shop Name (Dukaan)"
                        : "Buyer Business / Firm Name"
                    }
                    value={posForm.customerBusinessName}
                    onChange={(e) => setPosForm({ ...posForm, customerBusinessName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <input
                    type="text"
                    maxLength={15}
                    placeholder={isSimpleMode ? "Buyer GSTIN (Agar party ka ho)" : "Buyer GSTIN (15-digit)"}
                    value={posForm.customerGstin}
                    onChange={(e) => setPosForm({ ...posForm, customerGstin: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <input
                  type="text"
                  placeholder={
                    isSimpleMode
                      ? "Buyer Full Address (Kharedar ka Pata & Pincode)"
                      : "Buyer Billing / Delivery Address"
                  }
                  value={posForm.customerAddress}
                  onChange={(e) => setPosForm({ ...posForm, customerAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              {/* Multi-Item Stock-Linked POS Cart + Inline Quick Product Listing */}
              {(data.inventory.length > 0 || Boolean(handleQuickAddProduct)) && (
                <InlineBillProductPicker
                  inventory={data.inventory}
                  cart={posCart}
                  setCart={setPosCart}
                  selectedItemId={posForm.inventoryItemId}
                  qtyInput={posForm.quantity}
                  onQuickAddProduct={handleQuickAddProduct}
                  isSimpleMode={isSimpleMode}
                  accent="emerald"
                  showToast={showToast}
                  onSelectionPreview={(itemId, qStr, previewSummary, previewTotal) => {
                    setPosForm((prev) => ({
                      ...prev,
                      inventoryItemId: itemId,
                      quantity: qStr,
                      itemsSummary: previewSummary || prev.itemsSummary,
                      totalAmount: previewTotal || prev.totalAmount,
                    }));
                  }}
                  onCartSynced={(summary, totalStr) => {
                    setPosForm((prev) => ({
                      ...prev,
                      inventoryItemId: "",
                      quantity: "",
                      itemsSummary: summary,
                      totalAmount: totalStr,
                    }));
                  }}
                />
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Items Summary *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 5 Pcs LED Bulbs + 2 Packets Cables"
                  value={posForm.itemsSummary}
                  onChange={(e) => setPosForm({ ...posForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() =>
                    setPosForm({
                      ...posForm,
                      paymentMode:
                        posForm.paymentMode === "CREDIT" || posForm.paymentMode === "PARTIAL"
                          ? "UPI"
                          : posForm.paymentMode,
                    })
                  }
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold transition ${posForm.paymentMode !== "CREDIT" && posForm.paymentMode !== "PARTIAL"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white/70"
                    }`}
                >
                  Full Paid
                </button>
                <button
                  type="button"
                  onClick={() => setPosForm({ ...posForm, paymentMode: "PARTIAL" })}
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold transition ${posForm.paymentMode === "PARTIAL"
                    ? "bg-amber-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white/70"
                    }`}
                >
                  {isSimpleMode ? "Partial (Jama+Udhar)" : "Partial Paid"}
                </button>
                <button
                  type="button"
                  onClick={() => setPosForm({ ...posForm, paymentMode: "CREDIT" })}
                  className={`py-2 px-2 rounded-lg text-[11px] font-bold transition ${posForm.paymentMode === "CREDIT"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white/70"
                    }`}
                >
                  {isSimpleMode ? "Full Udhar" : "Full Credit"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <ModernSelect
                    value={posForm.paymentMode}
                    onChange={(e) => setPosForm({ ...posForm, paymentMode: e.target.value as "UPI" | "CASH" | "CARD" | "CREDIT" | "PARTIAL" })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="UPI">UPI (GPay / PhonePe)</option>
                    <option value="CASH">Cash Counter</option>
                    <option value="CARD">Card / POS</option>
                    <option value="PARTIAL">{isSimpleMode ? "Partial Paid (Jama + Udhar)" : "Partial Paid (Split Credit)"}</option>
                    <option value="CREDIT">{isSimpleMode ? "Full Credit (Udhar)" : "Credit Account"}</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "GST Slab (Agar ho)" : "GST Included (%)"}
                  </label>
                  <ModernSelect
                    value={posForm.gstRatePct || (isSimpleMode ? "0" : "18")}
                    onChange={(e) => setPosForm({ ...posForm, gstRatePct: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-semibold"
                  >
                    <option value="0">{isSimpleMode ? "0% (No GST)" : "0% Non-GST"}</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% GST</option>
                    <option value="28">28% GST</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Total Bill (₹) *" : "Total Amount (₹) *"}
                  </label>
                  <input
                    required
                    type="number"
                    placeholder="25400"
                    value={posForm.totalAmount}
                    onChange={(e) => setPosForm({ ...posForm, totalAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-bold"
                  />
                </div>
              </div>
              {posForm.paymentMode === "PARTIAL" && (() => {
                const billTotal = Number(posForm.totalAmount) || 0;
                const paidNow = Math.max(0, Number(posForm.paidAmount) || 0);
                const creditLeft = Math.max(0, billTotal - paidNow);
                return (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-950">
                        Partial Payment Split (Paid Now + Credit / Udhar)
                      </span>
                      {billTotal > 0 && (
                        <span className="text-[11px] font-bold text-amber-800">
                          Total: ₹{billTotal.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Paid Now / Jama (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={billTotal > 0 ? billTotal : undefined}
                          placeholder="e.g. 5000"
                          value={posForm.paidAmount}
                          onChange={(e) => setPosForm({ ...posForm, paidAmount: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Received Via
                        </label>
                        <ModernSelect
                          value={posForm.partialMode}
                          onChange={(e) =>
                            setPosForm({ ...posForm, partialMode: e.target.value as "CASH" | "UPI" | "CARD" })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-semibold"
                        >
                          <option value="CASH">Cash</option>
                          <option value="UPI">UPI (GPay / PhonePe)</option>
                          <option value="CARD">Card / POS</option>
                        </ModernSelect>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Paid Date
                        </label>
                        <input
                          type="date"
                          value={posForm.partialPaidDate || posForm.date || new Date().toISOString().split("T")[0]}
                          onChange={(e) => setPosForm({ ...posForm, partialPaidDate: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
                        />
                      </div>
                    </div>
                    {billTotal > 0 && (
                      <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
                        <div className="p-2 rounded-lg bg-white border border-amber-200/80">
                          <span className="text-slate-500 block text-[10px]">Total Bill</span>
                          <b className="text-slate-950">₹{billTotal.toLocaleString("en-IN")}</b>
                        </div>
                        <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                          <span className="text-emerald-700 block text-[10px]">Paid ({posForm.partialMode})</span>
                          <b className="text-emerald-800">₹{Math.min(billTotal, paidNow).toLocaleString("en-IN")}</b>
                        </div>
                        <div className="p-2 rounded-lg bg-amber-100/80 border border-amber-300">
                          <span className="text-amber-900 block text-[10px]">Udhar / Credit Left</span>
                          <b className="text-amber-950">₹{creditLeft.toLocaleString("en-IN")}</b>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm">
                  Generate POS Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MATERIAL TRANSFER NOTE (MTN) */}
      {modalOpen === "transfer" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Create Material Transfer Note (MTN)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTransfer} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">From Source Hub / Store</label>
                  <input
                    required
                    type="text"
                    list="dammerz-locations-datalist"
                    value={transferForm.fromLocation}
                    onChange={(e) => setTransferForm({ ...transferForm, fromLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {!isSimpleMode && data.businessProfile?.accountType !== "product_based"
                      ? "To Destination Site / Storehouse"
                      : "To Destination Site / Shop"}
                  </label>
                  <input
                    required
                    type="text"
                    list="dammerz-locations-datalist"
                    value={transferForm.toLocation}
                    onChange={(e) => setTransferForm({ ...transferForm, toLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Material / Item Name *</label>
                <input
                  required
                  type="text"
                  list="dammerz-inventory-datalist"
                  value={transferForm.itemName}
                  onChange={(e) => {
                    const val = e.target.value;
                    const matched = (data.inventory || []).find(
                      (i) => i.name.toLowerCase() === val.trim().toLowerCase()
                    );
                    setTransferForm({
                      ...transferForm,
                      itemName: val,
                      ...(matched ? { unit: matched.unit } : {}),
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {(() => {
                  const srcMatch = (data.inventory || []).find(
                    (i) =>
                      i.name.toLowerCase() === transferForm.itemName.trim().toLowerCase() &&
                      (i.warehouseName || i.siteName || "").toLowerCase() === transferForm.fromLocation.trim().toLowerCase()
                  );
                  if (!srcMatch) return null;
                  const reqQty = Number(transferForm.quantity) || 0;
                  const over = reqQty > srcMatch.currentStock;
                  return (
                    <p className={`mt-1 text-[11px] font-semibold ${over ? "text-rose-600" : "text-emerald-700"}`}>
                      Available at {srcMatch.warehouseName || srcMatch.siteName}: {srcMatch.currentStock} {srcMatch.unit}
                      {over ? " (Exceeds source balance!)" : ""}
                    </p>
                  );
                })()}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    required
                    type="number"
                    placeholder="200"
                    value={transferForm.quantity}
                    onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={transferForm.unit}
                    onChange={(e) => setTransferForm({ ...transferForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vehicle / Truck No</label>
                  <input
                    type="text"
                    value={transferForm.vehicleNo}
                    onChange={(e) => setTransferForm({ ...transferForm, vehicleNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Delivery Challan (DC) No</label>
                  <input
                    type="text"
                    value={transferForm.challanNo}
                    onChange={(e) => setTransferForm({ ...transferForm, challanNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Dispatch Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GOODS RECEIPT NOTE (GRN) */}
      {modalOpen === "grn" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Log Inward Goods Receipt Note (GRN)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateGRN} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PO Number</label>
                  <input
                    type="text"
                    value={grnForm.poNumber}
                    onChange={(e) => setGrnForm({ ...grnForm, poNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor / Supplier Name</label>
                  <input
                    required
                    type="text"
                    value={grnForm.vendorName}
                    onChange={(e) => setGrnForm({ ...grnForm, vendorName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Receiving Warehouse / Site Store</label>
                <input
                  required
                  type="text"
                  list="dammerz-locations-datalist"
                  value={grnForm.destination}
                  onChange={(e) => setGrnForm({ ...grnForm, destination: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    required
                    type="number"
                    placeholder="50"
                    value={grnForm.quantity}
                    onChange={(e) => setGrnForm({ ...grnForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={grnForm.unit}
                    onChange={(e) => setGrnForm({ ...grnForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">QC Status</label>
                  <ModernSelect
                    value={grnForm.qcStatus}
                    onChange={(e) => setGrnForm({ ...grnForm, qcStatus: e.target.value as "passed" | "rejected" | "conditional" })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="passed">Passed</option>
                    <option value="conditional">Conditional</option>
                    <option value="rejected">Rejected</option>
                  </ModernSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Material Received *</label>
                  <input
                    required
                    type="text"
                    list="dammerz-inventory-datalist"
                    value={grnForm.itemName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matched = (data.inventory || []).find(
                        (i) => i.name.toLowerCase() === val.trim().toLowerCase()
                      );
                      setGrnForm({
                        ...grnForm,
                        itemName: val,
                        ...(matched ? { unit: matched.unit } : {}),
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor Invoice No</label>
                  <input
                    type="text"
                    value={grnForm.invoiceNo}
                    onChange={(e) => setGrnForm({ ...grnForm, invoiceNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Save GRN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MATERIAL ISSUE SLIP (MIS) */}
      {modalOpen === "issue" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Issue Material to Contractor / Gang (MIS)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateIssue} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store / Yard Location</label>
                <input
                  required
                  type="text"
                  list="dammerz-locations-datalist"
                  value={issueForm.location}
                  onChange={(e) => setIssueForm({ ...issueForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contractor / Mason Gang *</label>
                  <input
                    required
                    type="text"
                    value={issueForm.contractorOrGang}
                    onChange={(e) => setIssueForm({ ...issueForm, contractorOrGang: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Work Package / Floor</label>
                  <input
                    type="text"
                    value={issueForm.workPackage}
                    onChange={(e) => setIssueForm({ ...issueForm, workPackage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Material Issued *</label>
                  <input
                    required
                    type="text"
                    list="dammerz-inventory-datalist"
                    value={issueForm.itemName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matched = (data.inventory || []).find(
                        (i) => i.name.toLowerCase() === val.trim().toLowerCase()
                      );
                      setIssueForm({
                        ...issueForm,
                        itemName: val,
                        ...(matched ? { unit: matched.unit } : {}),
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quantity ({issueForm.unit || "Units"}) *
                  </label>
                  <input
                    required
                    type="number"
                    placeholder="40"
                    value={issueForm.quantity}
                    onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              {(() => {
                const srcMatch = (data.inventory || []).find(
                  (i) =>
                    i.name.toLowerCase() === issueForm.itemName.trim().toLowerCase() &&
                    (i.warehouseName || i.siteName || "").toLowerCase() === issueForm.location.trim().toLowerCase()
                );
                if (!srcMatch) return null;
                const reqQty = Number(issueForm.quantity) || 0;
                const over = reqQty > srcMatch.currentStock;
                return (
                  <p className={`text-[11px] font-semibold ${over ? "text-rose-600" : "text-emerald-700"}`}>
                    In stock at {srcMatch.warehouseName || srcMatch.siteName}: {srcMatch.currentStock} {srcMatch.unit}
                    {over ? " (Exceeds available stock!)" : ""}
                  </p>
                );
              })()}
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Issue Slip (MIS)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE RETAIL POS GST BILL RECEIPT */}
      {selectedShopBillForPrint && (() => {
        const posLedger = buildBillPaymentLedger({
          totalAmount: selectedShopBillForPrint.totalAmount,
          paidAmount: selectedShopBillForPrint.paidAmount,
          paymentHistory: selectedShopBillForPrint.paymentHistory,
          billDate: selectedShopBillForPrint.date,
          partialMode: selectedShopBillForPrint.partialMode,
          partialPaidDate: selectedShopBillForPrint.partialPaidDate,
          paymentMode: selectedShopBillForPrint.paymentMode,
        });
        const handlePrintPosReceipt = printReceiptArea;
        const widthCls =
          posPrintSize === "thermal-58"
            ? "max-w-[240px] mx-auto p-3 text-[10.5px]"
            : posPrintSize === "thermal-80"
              ? "max-w-[330px] mx-auto p-4 text-[11px]"
              : "w-full p-5 text-xs";
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className={`bg-white rounded-2xl border border-slate-200 w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto ${posPrintSize === "a4" ? "max-w-xl" : "max-w-md"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 print:hidden">
                <h3 className="font-bold text-slate-900 text-sm">POS Counter {isSimpleMode ? "Receipt" : "GST Receipt"}</h3>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                  {(
                    [
                      { key: "thermal-80", label: "80mm" },
                      { key: "thermal-58", label: "58mm" },
                      { key: "a4", label: "A4" },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.key}
                      type="button"
                      onClick={() => setPosPrintSize(sz.key)}
                      className={`px-2 py-1 rounded-md transition ${posPrintSize === sz.key ? "bg-slate-900 text-white shadow-2xs" : "text-slate-600 hover:bg-white/70"
                        }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
                <button onClick={() => setSelectedShopBillForPrint(null)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div
                id="crm-receipt-print-area"
                data-print-size={posPrintSize}
                className={`mt-4 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 font-mono text-slate-800 space-y-3 ${widthCls}`}
              >
                <div className="text-center border-b border-dashed border-slate-300 pb-3">
                  <div className="font-extrabold text-sm text-slate-950 uppercase">
                    {data.businessProfile?.companyName || selectedShopBillForPrint.shopName}
                  </div>
                  {selectedShopBillForPrint.shopName !== data.businessProfile?.companyName && (
                    <div className="text-[10px] text-slate-600 font-semibold">
                      Branch: {selectedShopBillForPrint.shopName}
                    </div>
                  )}
                  {(data.businessProfile?.address || data.businessProfile?.city) && (
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {[data.businessProfile?.address, data.businessProfile?.city, data.businessProfile?.state]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-600 font-bold mt-1">
                    {selectedShopBillForPrint.taxGst > 0 ? "TAX INVOICE / COUNTER POS BILL" : "COUNTER POS BILL / CASH MEMO"}
                  </div>
                  {data.businessProfile?.gstin && (
                    <div className="text-[10px] text-slate-700 font-bold mt-0.5">
                      Seller GSTIN: {data.businessProfile.gstin}
                    </div>
                  )}
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Bill No: <strong>{selectedShopBillForPrint.billNumber}</strong></span>
                  <span>Date: {selectedShopBillForPrint.date}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] space-y-0.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Billed To (Kharedar):</div>
                  {selectedShopBillForPrint.customerBusinessName && (
                    <div className="font-extrabold text-slate-950 uppercase">
                      {selectedShopBillForPrint.customerBusinessName}
                    </div>
                  )}
                  <div>
                    {selectedShopBillForPrint.customerBusinessName ? "Contact: " : "Customer: "}
                    <strong>{selectedShopBillForPrint.customerName}</strong>
                  </div>
                  {selectedShopBillForPrint.customerAddress && (
                    <div className="text-slate-600">Addr: {selectedShopBillForPrint.customerAddress}</div>
                  )}
                  <div>Phone: {selectedShopBillForPrint.customerPhone}</div>
                  {selectedShopBillForPrint.customerGstin && (
                    <div className="font-bold text-slate-900">
                      Buyer GSTIN: {selectedShopBillForPrint.customerGstin}
                    </div>
                  )}
                </div>
                <div className="border-t border-b border-dashed border-slate-300 py-2.5">
                  <div className="font-bold text-slate-900 mb-1">Items Description:</div>
                  {selectedShopBillForPrint.lineItems && selectedShopBillForPrint.lineItems.length > 0 ? (
                    <div className="space-y-1 text-[11px]">
                      {selectedShopBillForPrint.lineItems.map((li, idx) => (
                        <div key={idx} className="flex justify-between gap-2 text-slate-700">
                          <span>
                            {li.quantity} {li.unit} × {li.name}
                          </span>
                          <span className="font-semibold text-slate-900 shrink-0">
                            ₹{Math.round(li.quantity * li.unitPrice).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-slate-700">{selectedShopBillForPrint.itemsSummary}</div>
                  )}
                </div>
                <div className="space-y-1 text-[11px]">
                  {selectedShopBillForPrint.taxGst > 0 && (() => {
                    const taxable = selectedShopBillForPrint.totalAmount - selectedShopBillForPrint.taxGst;
                    const ratePct =
                      selectedShopBillForPrint.gstRatePct ||
                      (taxable > 0 ? Math.round((selectedShopBillForPrint.taxGst / taxable) * 100) : 18);
                    const half = ratePct / 2;
                    return (
                      <>
                        <div className="flex justify-between">
                          <span>Taxable Value:</span>
                          <span>₹{taxable.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>CGST ({half}%) + SGST ({half}%):</span>
                          <span>₹{selectedShopBillForPrint.taxGst.toLocaleString("en-IN")}</span>
                        </div>
                      </>
                    );
                  })()}
                  <div className="flex justify-between text-sm font-extrabold text-slate-950 border-t border-slate-300 pt-1.5 mt-1">
                    <span>NET PAYABLE:</span>
                    <span>₹{selectedShopBillForPrint.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div
                    className={`flex justify-between text-[11px] font-bold pt-1 ${selectedShopBillForPrint.paymentMode === "CREDIT" ? "text-amber-700" : "text-emerald-700"
                      }`}
                  >
                    <span>Payment Mode:</span>
                    <span>
                      {selectedShopBillForPrint.paymentMode === "CREDIT"
                        ? (selectedShopBillForPrint.paidAmount || 0) > 0
                          ? `PARTIAL (${selectedShopBillForPrint.partialMode || "CASH"} + UDHAR)`
                          : "CREDIT (UDHAR / UNPAID)"
                        : `${selectedShopBillForPrint.paymentMode} (PAID)`}
                    </span>
                  </div>
                  {selectedShopBillForPrint.paymentMode === "CREDIT" && (selectedShopBillForPrint.paidAmount || 0) > 0 && (
                    <>
                      <div className="flex justify-between text-[11px] font-bold text-emerald-700">
                        <span>
                          Paid Now ({selectedShopBillForPrint.partialMode || "CASH"}
                          {selectedShopBillForPrint.partialPaidDate ? ` · ${selectedShopBillForPrint.partialPaidDate}` : ""}):
                        </span>
                        <span>₹{(selectedShopBillForPrint.paidAmount || 0).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between text-xs font-extrabold text-amber-800 border-t border-dashed border-amber-300 pt-1">
                        <span>Credit / Udhar Balance Due:</span>
                        <span>
                          ₹{Math.max(0, selectedShopBillForPrint.totalAmount - (selectedShopBillForPrint.paidAmount || 0)).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </>
                  )}
                  {posLedger.rows.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-dashed border-slate-300 space-y-1 text-[10.5px]">
                      <div className="font-extrabold text-slate-900 uppercase">Payment Ledger (Date-Wise):</div>
                      {posLedger.rows.map((r) => (
                        <div key={r.id} className="flex items-center justify-between gap-2">
                          <span className="text-slate-700 truncate">
                            {r.date} ({r.mode})
                          </span>
                          <span className="shrink-0 font-bold text-emerald-700">
                            -₹{r.amount.toLocaleString("en-IN")}
                            <span className="text-slate-500 font-normal ml-1">
                              {r.runningDueAfter > 0 ? `(Left ₹${r.runningDueAfter.toLocaleString("en-IN")})` : "(Settled)"}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
                  Thank you for doing business with {data.businessProfile?.companyName || selectedShopBillForPrint.shopName}!
                </div>
              </div>
              <div className="mt-4 flex flex-wrap justify-end gap-2 print:hidden">
                <button
                  onClick={() => setSelectedShopBillForPrint(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Close
                </button>
                {(() => {
                  const rawDigits = (selectedShopBillForPrint.customerPhone || "").replace(/\D/g, "");
                  const waPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
                  const statusWord =
                    selectedShopBillForPrint.paymentMode === "CREDIT"
                      ? (selectedShopBillForPrint.paidAmount || 0) > 0
                        ? `Partial Paid ₹${(selectedShopBillForPrint.paidAmount || 0).toLocaleString("en-IN")} (${selectedShopBillForPrint.partialMode || "CASH"}${selectedShopBillForPrint.partialPaidDate ? ` on ${selectedShopBillForPrint.partialPaidDate}` : ""}) | Credit Due ₹${Math.max(0, selectedShopBillForPrint.totalAmount - (selectedShopBillForPrint.paidAmount || 0)).toLocaleString("en-IN")}`
                        : "Credit / Udhar"
                      : `Paid (${selectedShopBillForPrint.paymentMode})`;
                  const gstLine =
                    selectedShopBillForPrint.taxGst > 0
                      ? `\nGST: ₹${selectedShopBillForPrint.taxGst.toLocaleString("en-IN")}`
                      : "";
                  const ledgerLines = formatBillLedgerForWhatsApp(posLedger.rows);
                  const buyerLines = [
                    selectedShopBillForPrint.customerBusinessName ? `Buyer Firm: ${selectedShopBillForPrint.customerBusinessName}` : "",
                    `Customer: ${selectedShopBillForPrint.customerName}`,
                    selectedShopBillForPrint.customerAddress ? `Address: ${selectedShopBillForPrint.customerAddress}` : "",
                    selectedShopBillForPrint.customerGstin ? `Buyer GSTIN: ${selectedShopBillForPrint.customerGstin}` : "",
                  ]
                    .filter(Boolean)
                    .join("\n");
                  return (
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                        `*${data.businessProfile?.companyName || selectedShopBillForPrint.shopName}*\nBill No: ${selectedShopBillForPrint.billNumber}\nDate: ${selectedShopBillForPrint.date}\n${buyerLines}\nItems: ${selectedShopBillForPrint.itemsSummary}${gstLine}\n*Total (${statusWord}): ₹${selectedShopBillForPrint.totalAmount.toLocaleString("en-IN")}*${ledgerLines}\nThank you for your business!`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Send on WhatsApp</span>
                    </a>
                  );
                })()}
                <button
                  onClick={handlePrintPosReceipt}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print ({posPrintSize === "a4" ? "A4" : posPrintSize === "thermal-58" ? "58mm" : "80mm"})</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: CREATE TEAM LOGIN (OWNER ONLY) */}
      {modalOpen === "user_login" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Create Team Login (Owner Only)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5 text-xs">
              {data.staff.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Prefill from Onboarded Employee (Optional)
                  </label>
                  <ModernSelect
                    value={userStaffPickId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setUserStaffPickId(id);
                      const picked = data.staff.find((st) => String(st.id) === id);
                      if (picked) {
                        const slug = picked.name
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, ".")
                          .replace(/(^\.|\.$)/g, "");
                        setUserForm((prev) => ({
                          ...prev,
                          name: picked.name,
                          phone: picked.phone || prev.phone,
                          assignedSite: picked.siteName || prev.assignedSite,
                          username: picked.email || (slug ? `${slug}@dammerz.in` : prev.username),
                          password: prev.password || `Dmr@${Math.floor(1000 + Math.random() * 9000)}`,
                          role: picked.trade.toLowerCase().includes("manager")
                            ? "project_manager"
                            : picked.trade.toLowerCase().includes("engineer")
                              ? "site_engineer"
                              : "supervisor",
                        }));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="">-- Select Employee to Auto-Fill --</option>
                    {data.staff.map((st) => (
                      <option key={st.id} value={String(st.id)}>
                        {st.name} ({st.trade} · {st.siteName})
                      </option>
                    ))}
                  </ModernSelect>
                </div>
              )}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                Staff logins (Supervisor, Site Engineer, Project Manager, Manager) are automatically restricted from approving requests or creating new logins.
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Rajesh Yadav"
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role *</label>
                  <ModernSelect
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-semibold"
                  >
                    <option value="supervisor">Supervisor (Restricted)</option>
                    <option value="site_engineer">Site Engineer (Restricted)</option>
                    <option value="project_manager">Project Manager (Restricted)</option>
                    <option value="manager">Manager (Restricted)</option>
                    <option value="owner">Owner / Co-Admin (Full Access)</option>
                  </ModernSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Login Username / Email *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. supervisor2@dammerz.in"
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Password *</label>
                    <button
                      type="button"
                      onClick={() =>
                        setUserForm({ ...userForm, password: `Dmr@${Math.floor(1000 + Math.random() * 9000)}` })
                      }
                      className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                  <input
                    required
                    type="text"
                    placeholder="Set login password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Site / Shop</label>
                  <ModernSelect
                    value={userForm.assignedSite}
                    onChange={(e) => setUserForm({ ...userForm, assignedSite: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                  >
                    <option value="">All Assigned Sites &amp; Shops</option>
                    {data.sites.length > 0 && (
                      <optgroup label="Projects &amp; Sites">
                        {data.sites.map((s) => (
                          <option key={`site-${s.id}`} value={s.name}>
                            {s.name} ({s.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {(data.shops || []).length > 0 && (
                      <optgroup label="Retail Shops &amp; Counters">
                        {(data.shops || []).map((sh) => (
                          <option key={`shop-${sh.id}`} value={sh.name}>
                            {sh.name} ({sh.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {(data.warehouses || []).length > 0 && (
                      <optgroup label="Warehouses &amp; Hubs">
                        {(data.warehouses || []).map((wh) => (
                          <option key={`wh-${wh.id}`} value={wh.name}>
                            {wh.name} ({wh.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98110 00000"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Create Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BUSINESS PROFILE & ACCOUNT TYPE (OWNER ONLY + PASSWORD CONFIRMATION) */}
      {modalOpen === "business_profile" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Business Profile &amp; Account Configuration</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setProfileConfirmError("");
                const isFederatedSession = authMethod === "google" || authMethod === "payu";
                if (isFederatedSession) {
                  const expectedEmail = (currentUser?.username || "").trim().toLowerCase();
                  if (!expectedEmail || profileConfirmPassword.trim().toLowerCase() !== expectedEmail) {
                    setProfileConfirmError(`Please type your signed-in Owner email (${expectedEmail}) to confirm changes.`);
                    return;
                  }
                  try {
                    const sessRes = await fetch("/api/auth/session", { cache: "no-store", credentials: "include" });
                    if (sessRes.ok) {
                      const sessJson = await sessRes.json();
                      if (!sessJson.authenticated || sessJson.user?.role !== "owner") {
                        setProfileConfirmError("Owner session expired. Please sign in again.");
                        return;
                      }
                    }
                  } catch { }
                } else {
                  try {
                    const res = await fetch("/api/auth/login", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        username: currentUser?.username || defaultOwnerAccount.username,
                        password: profileConfirmPassword,
                        workspaceId,
                        fallbackUsers: data.users || [defaultOwnerAccount],
                      }),
                    });
                    const authCheck = await res.json();
                    if (!res.ok || !authCheck.success) {
                      setProfileConfirmError("Incorrect Owner password. Changes were not saved.");
                      return;
                    }
                  } catch {
                    setProfileConfirmError("Unable to verify Owner password.");
                    return;
                  }
                }
                const finalized: BusinessProfile = {
                  ...profileDraft,
                  onboardingCompleted: true,
                };
                updateStateAndPersist((prev) => ({
                  ...prev,
                  businessProfile: finalized,
                }));
                try {
                  localStorage.setItem("dammerz_business_profile", JSON.stringify(finalized));
                } catch { }
                setProfileConfirmPassword("");
                setModalOpen("none");
                showToast("Business Profile updated & synced.");
                triggerMotionConfirm("saved", "BUSINESS PROFILE SAVED", `${finalized.companyName} verified & synced`);
              }}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Registered Business Account Type
                  </span>
                  <div className="text-sm font-extrabold text-slate-950 mt-0.5 flex items-center gap-1.5">
                    {profileDraft.accountType === "product_based" ? (
                      <>
                        <Store className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Product-Based Business (Retail, POS &amp; Warehouse)</span>
                      </>
                    ) : (
                      <>
                        <HardHat className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Service-Based Business (Projects, Sites &amp; Labor)</span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {profileDraft.onboardingCompleted
                      ? "Locked to your Business Profile Type selected during onboarding."
                      : "Select your primary business model below to complete profile setup."}
                  </p>
                </div>
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              </div>

              {!profileDraft.onboardingCompleted && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Select Business Model (One-Time Setup)</label>
                  <ModernSelect
                    value={profileDraft.accountType || "service_based"}
                    onChange={(e) => {
                      const nextType = e.target.value as BusinessAccountType;
                      setProfileDraft({
                        ...profileDraft,
                        accountType: nextType,
                        industryCategory:
                          nextType === "product_based"
                            ? "Building Material & Hardware Retail/Wholesale"
                            : "Civil Construction & Contracting",
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="service_based">Service-Based (Construction, Contractors, Agencies)</option>
                    <option value="product_based">Product-Based (Showrooms, Manufacturers, Dealers &amp; Distributors)</option>
                  </ModernSelect>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Business Size &amp; App Mode</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setProfileDraft({ ...profileDraft, businessSize: "small_local" })}
                    className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSize === "small_local"
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <div className="font-bold">Small &amp; Growing SME (Easy Mode)</div>
                    <div className="text-[10px] opacity-85 mt-0.5">Clean UI, POS, Stock &amp; Attendance (Hajri)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileDraft({ ...profileDraft, businessSize: "mid_enterprise" })}
                    className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSize !== "small_local"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <div className="font-bold">Mid-Size / Enterprise</div>
                    <div className="text-[10px] opacity-85 mt-0.5">Tenders, AI Agents &amp; Full Suite</div>
                  </button>
                </div>
              </div>

              {profileDraft.accountType === "product_based" && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Product Business Focus</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setProfileDraft({ ...profileDraft, businessSubType: "retail_wholesale" })}
                      className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSubType !== "manufacturing"
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="font-bold">Retail / Wholesale Shop</div>
                      <div className="text-[10px] opacity-85 mt-0.5">Shops, Showrooms &amp; POS</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileDraft({ ...profileDraft, businessSubType: "manufacturing" })}
                      className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSubType === "manufacturing"
                        ? "border-indigo-700 bg-indigo-700 text-white"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <div className="font-bold">Manufacturing / Factory</div>
                      <div className="text-[10px] opacity-85 mt-0.5">Plants, Workshops &amp; Dispatch</div>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.companyName || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, companyName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={profileDraft.gstin || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, gstin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.ownerName || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, ownerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner WhatsApp Number</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.phone || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Shop / Office Full Address (Printed on Bills)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Plot 12, Industrial Area Phase 2, Near Main Chowk"
                  value={profileDraft.address || ""}
                  onChange={(e) => setProfileDraft({ ...profileDraft, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={profileDraft.city || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={profileDraft.state || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Owner Confirmation (Password or Email for Google/PayU sessions) */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="flex items-center gap-1.5 font-bold text-amber-950">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  <span>
                    {authMethod === "google" || authMethod === "payu"
                      ? `Type Owner Email (${currentUser?.username}) to Confirm *`
                      : "Owner Confirmation Password Required *"}
                  </span>
                </label>
                <input
                  type={authMethod === "google" || authMethod === "payu" ? "email" : "password"}
                  required
                  placeholder={
                    authMethod === "google" || authMethod === "payu"
                      ? currentUser?.username || "Enter Owner email to confirm"
                      : "Enter Owner login password to confirm changes"
                  }
                  value={profileConfirmPassword}
                  onChange={(e) => {
                    setProfileConfirmPassword(e.target.value);
                    setProfileConfirmError("");
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {profileConfirmError && (
                  <p className="text-[11px] font-bold text-red-600">{profileConfirmError}</p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Confirm &amp; Save Business Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT APPROVAL REQUEST (OWNER ONLY) */}
      {modalOpen === "edit_approval" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">
                Edit Approval Request #{editingApprovalId} (Owner Only)
              </h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Summary *</label>
                <input
                  type="text"
                  value={approvalEditForm.summary}
                  onChange={(e) => setApprovalEditForm({ ...approvalEditForm, summary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Site / Shop Location</label>
                <input
                  type="text"
                  value={approvalEditForm.siteName}
                  onChange={(e) => setApprovalEditForm({ ...approvalEditForm, siteName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Item / Material Name</label>
                  <input
                    type="text"
                    placeholder="e.g. UltraTech Cement"
                    value={approvalEditForm.item}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, item: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity / Present Count</label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={approvalEditForm.quantity}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 22500"
                    value={approvalEditForm.totalAmount}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, totalAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Party / Staff Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sharma Builders or Rahul"
                    value={approvalEditForm.partyName}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, partyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              {approvalEditError && (
                <p className="text-[11px] font-bold text-red-600">{approvalEditError}</p>
              )}
              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveApprovalEdit(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveApprovalEdit(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
                >
                  Save &amp; Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: 1-TAP RAW MATERIAL -> READY PRODUCTION BATCH (FOR SMALL MANUFACTURERS & WORKSHOPS) */}
      {modalOpen === "production" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
                  <Factory className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode ? "Raw → Ready Production (Bana)" : "Production Batch: Raw Material → Finished Goods"}
                  </h3>
                  <p className="text-[11px] text-slate-500">Add finished goods made today &amp; subtract raw material in 1 tap</p>
                </div>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductionBatch} className="mt-4 space-y-4 text-xs">
              {/* Step 1: Ready Product */}
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-indigo-950">
                    {isSimpleMode ? "1. Finished Item Made (Kya Banaya?)" : "1. Finished Product Made"}
                  </span>
                  <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-indigo-200 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setProdTargetMode("existing")}
                      className={`px-2 py-1 rounded ${prodTargetMode === "existing" ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                    >
                      Existing Item
                    </button>
                    <button
                      type="button"
                      onClick={() => setProdTargetMode("new")}
                      className={`px-2 py-1 rounded ${prodTargetMode === "new" ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                    >
                      + New Item
                    </button>
                  </div>
                </div>

                {prodTargetMode === "existing" && data.inventory.length > 0 ? (
                  <ModernSelect
                    value={prodFinishedId || String(data.inventory[0]?.id || "")}
                    onChange={(e) => setProdFinishedId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-indigo-200 bg-white font-semibold"
                  >
                    {data.inventory.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.currentStock} {item.unit} available)
                      </option>
                    ))}
                  </ModernSelect>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <input
                        type="text"
                        required
                        placeholder="e.g. Precast Block 8-inch"
                        value={prodNewName}
                        onChange={(e) => setProdNewName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-semibold"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Unit (Pcs)"
                      value={prodNewUnit}
                      onChange={(e) => setProdNewUnit(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white font-semibold"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">
                      {isSimpleMode ? "Quantity Made (Kitna Banaya?) *" : "Quantity Made *"}
                    </label>
                    {prodTargetMode === "new" && (
                      <input
                        type="number"
                        placeholder="Rate ₹/unit"
                        value={prodNewRate}
                        onChange={(e) => setProdNewRate(e.target.value)}
                        className="w-28 px-2.5 py-1 rounded-lg border border-indigo-200 bg-white text-[11px]"
                      />
                    )}
                  </div>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 100"
                    value={prodQty}
                    onChange={(e) => setProdQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white font-extrabold text-sm"
                  />
                  <div className="flex items-center gap-1.5">
                    {[10, 25, 50, 100, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setProdQty(String((Number(prodQty) || 0) + amt))}
                        className="flex-1 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 active:scale-95 transition"
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 2: Optional Raw Material Deduct */}
              {data.inventory.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2.5">
                  <span className="font-extrabold text-amber-950 block">
                    {isSimpleMode ? "2. Raw Material Used (Kharch - Optional)" : "2. Raw Material Consumed (Optional)"}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <ModernSelect
                        value={prodRawId}
                        onChange={(e) => setProdRawId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white font-semibold"
                      >
                        <option value="">None / Skip raw deduction</option>
                        {data.inventory.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.currentStock} {item.unit})
                          </option>
                        ))}
                      </ModernSelect>
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder="Qty used"
                      value={prodRawQty}
                      onChange={(e) => setProdRawQty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white font-bold"
                    />
                  </div>
                </div>
              )}

              {(data.shops || []).length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Factory / Branch Unit</label>
                  <ModernSelect
                    value={prodBranchId || String(data.shops?.[0]?.id || "")}
                    onChange={(e) => setProdBranchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {(data.shops || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({getBranchMeta(s.branchType).shortLabel})
                      </option>
                    ))}
                  </ModernSelect>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-sm active:scale-95 transition"
                >
                  Save Ready Stock ✓
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DETAILED HINGLISH USER GUIDE */}
      {modalOpen === "help_guide" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>Dammerz Business Management Application — Complete Hinglish User Guide</span>
              </h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-950 text-sm">1. Login aur Role Control (Owner vs. Staff)</p>
                <p className="mt-1">
                  • <b>Owner Login</b> (<span className="font-mono">owner@dammerz.in</span>): Full power hai — naye team logins banana (<b>Team Logins &amp; Access</b>), Business Profile edit karna (Owner password confirmation ke saath), aur har pending request ko <b>Edit / Approve / Decline</b> karna.<br />
                  • <b>Staff Logins</b> (Supervisor, Site Engineer, Project Manager, Manager): Ye log site updates, DPR, POS bills, aur AI chat entries bhej sakte hain, lekin <b>Approvals approve nahi kar sakte</b> aur <b>naye logins create nahi kar sakte</b>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                <p className="font-bold text-blue-950 text-sm">2. Service-Based vs. Product-Based Account</p>
                <p className="mt-1 text-blue-900">
                  • <b>Service-Based</b> (Contractors, Builders, Agencies): Isme <b>Projects &amp; Sites</b>, <b>Daily Progress (DPR)</b>, <b>Tenders &amp; EMD</b>, aur <b>Site Material</b> main focus hota hai.<br />
                  • <b>Product-Based</b> (Hardware Shops, Material Depots, Wholesalers): Isme <b>Shops &amp; Retail POS</b> (UPI/Cash thermal GST bill), <b>Warehouse Stock</b>, aur <b>Sales &amp; Restock POs</b> main focus hota hai.<br />
                  • Business Type onboarding ke time lock ho jata hai taaki data aur workflow hamesha clean rahe.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="font-bold text-indigo-950 text-sm">3. Site Staff AI Chatbot &amp; Voice Note</p>
                <p className="mt-1 text-indigo-900">
                  • <b>AI Chat</b> mein aapka staff simple Hinglish ya English mein likh ya bol (<b>Voice Note</b> button) sakta hai:<br />
                  &nbsp;&nbsp;— <i>&quot;Aaj 200 bags UltraTech cement receive hua&quot;</i> (Inventory)<br />
                  &nbsp;&nbsp;— <i>&quot;Today 18 masons and 24 helpers present&quot;</i> (Attendance)<br />
                  &nbsp;&nbsp;— <i>&quot;Sold 50 bags cement to Sharma Builders for 22500&quot;</i> (Sales)<br />
                  &nbsp;&nbsp;— <i>&quot;Purchased 10 tons steel from Jindal for 620000&quot;</i> (Purchase)<br />
                  • Gemini AI isse automatically structured data bana kar <b>Owner Approval Queue</b> mein daal deta hai.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200">
                <p className="font-bold text-white text-sm">4. Agentic AI Autopilot &amp; Owner Approval Queue</p>
                <p className="mt-1">
                  • Home screen par <b>Run Agentic Scan</b> dabane se AI aapke low-stock items, unpaid bills, aur site budget ko khud scan karke ready-made actions banata hai (jaise Restock PO ya Payment Follow-up).<br />
                  • <b>Owner Approval Queue</b> mein Owner kisi bhi request ko <b>Edit</b> (pencil icon) karke quantity/amount sudhaar sakta hai aur <b>Save &amp; Approve</b> kar sakta hai — approve hote hi data live database mein save ho jata hai.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="font-bold text-emerald-950 text-sm">5. Staff Attendance Calendar &amp; Present-Basis Salary</p>
                <p className="mt-1 text-emerald-900">
                  • <b>Staff &amp; Labor</b> page par har worker ke saamne aaj ka <b>Present | Half | Absent</b> toggle hai.<br />
                  • Neeche <b>Monthly Attendance Calendar</b> mein kisi bhi date par click karke <b>P (Present)</b>, <b>H (Half Day = 0.5)</b>, ya <b>A (Absent)</b> mark karein.<br />
                  • Salary aur <b>Printable Payslip</b> automatically actual Present Days ke hisaab se calculate hoti hai!
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <p className="font-bold text-amber-950 text-sm">6. Owner WhatsApp Control &amp; Multi-Device Sync</p>
                <p className="mt-1 text-amber-900">
                  • <b>WhatsApp AI Agent &amp; Setup</b> mein Owner apna WhatsApp number save karke direct WhatsApp ya Console Agent se sales, stock, aur approvals (<b>APPROVE ALL</b>, <b>APPROVE [ID]</b>) pooch aur control kar sakta hai.<br />
                  • Saara data Neon PostgreSQL se sync hota hai taaki phone aur laptop dono par live updates dikhein.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModalOpen("none")}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
              >
                Samajh Aa Gaya (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BUSINESS EXPENSE (KHARCH LIKHO) */}
      {modalOpen === "expense" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-950 text-base">
                  {isSimpleMode ? "Add Daily Expense (Kharch Likho)" : "Log Operating Expense"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Rent, electricity, delivery tempo freight, salaries or petty cash
                </p>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                <div className="flex flex-wrap gap-1.5">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setExpCategory(cat)}
                      className={`px-2.5 py-1.5 rounded-lg border font-semibold transition ${expCategory === cat
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Note / Title</label>
                <input
                  type="text"
                  placeholder="e.g. Tempo Delivery Freight / Monthly Rent"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 2500"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid Via</label>
                  <ModernSelect
                    value={expPayMode}
                    onChange={(e) => setExpPayMode(e.target.value as "CASH" | "UPI" | "BANK")}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                  </ModernSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {data.businessProfile?.accountType === "product_based" ? "Branch / Shop" : "Assign to Site / Project"}
                  </label>
                  {data.businessProfile?.accountType !== "product_based" && data.sites.length > 0 ? (
                    <ModernSelect
                      value={expBranchName}
                      onChange={(e) => setExpBranchName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      <option value="">General / Head Office</option>
                      {data.sites.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </ModernSelect>
                  ) : data.businessProfile?.accountType === "product_based" && (data.shops || []).length > 0 ? (
                    <ModernSelect
                      value={expBranchName}
                      onChange={(e) => setExpBranchName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      <option value="">Main Business / General</option>
                      {(data.shops || []).map((sh) => (
                        <option key={sh.id} value={sh.name}>
                          {sh.name} ({sh.code})
                        </option>
                      ))}
                    </ModernSelect>
                  ) : (
                    <input
                      type="text"
                      placeholder={
                        data.businessProfile?.accountType === "product_based"
                          ? "Main Shop / Godown"
                          : "Main Site / Office"
                      }
                      value={expBranchName}
                      onChange={(e) => setExpBranchName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                    />
                  )}
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700"
                >
                  Save Expense (Kharch)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QUOTATION / PRICE ESTIMATE */}
      {modalOpen === "quotation" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-950 text-base">
                  {isSimpleMode ? "Create Price Estimate / Quote (Rate Quotation)" : "Create Sales Quotation"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Send rate quote on WhatsApp first, then convert to Order or GST Bill in 1 tap
                </p>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveQuotation} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer / Party Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Agarwal Construction"
                    value={quoteCustomer}
                    onChange={(e) => setQuoteCustomer(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="+91 98..."
                    value={quotePhone}
                    onChange={(e) => setQuotePhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              {data.inventory.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Pick Item (Optional)</label>
                    <ModernSelect
                      value={quoteItemId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const picked = data.inventory.find((i) => String(i.id) === val);
                        const q = Number(quoteQty) || 1;
                        setQuoteItemId(val);
                        if (picked) {
                          setQuoteSummary(`${q} ${picked.unit} ${picked.name}`);
                          setQuoteAmount(String(q * picked.unitCost));
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select item to auto-calculate...</option>
                      {data.inventory.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} (₹{i.unitCost}/{i.unit})
                        </option>
                      ))}
                    </ModernSelect>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Qty</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="50"
                      value={quoteQty}
                      onChange={(e) => {
                        const qVal = e.target.value;
                        setQuoteQty(qVal);
                        const picked = data.inventory.find((i) => String(i.id) === quoteItemId);
                        const q = Number(qVal) || 0;
                        if (picked && q > 0) {
                          setQuoteSummary(`${q} ${picked.unit} ${picked.name}`);
                          setQuoteAmount(String(q * picked.unitCost));
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quoted Items Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 200 Bags Cement + 25 Boxes Tiles"
                  value={quoteSummary}
                  onChange={(e) => setQuoteSummary(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Total (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="50000"
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quote Valid Until</label>
                  <input
                    type="date"
                    value={quoteValidUntil}
                    onChange={(e) => setQuoteValidUntil(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  Save Estimate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: STOCK RETURN (MAAL WAPSI — SALES / PURCHASE RETURN) */}
      {modalOpen === "stock_return" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-950 text-base">
                  {isSimpleMode ? "Stock Return (Maal Wapsi)" : "Log Sales / Purchase Return"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Automatically updates stock quantity and records refund/credit
                </p>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStockReturn} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRetType("sales_return")}
                  className={`p-2.5 rounded-xl border text-left font-bold transition ${retType === "sales_return"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                >
                  <div>Customer Return</div>
                  <div className="text-[10px] opacity-85">+ Adds back to Stock</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRetType("purchase_return")}
                  className={`p-2.5 rounded-xl border text-left font-bold transition ${retType === "purchase_return"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                >
                  <div>Return to Supplier</div>
                  <div className="text-[10px] opacity-85">- Deducts from Stock</div>
                </button>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {retType === "sales_return" ? "Customer Name *" : "Vendor / Supplier Name *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={retType === "sales_return" ? "e.g. Sharma Contractor" : "e.g. UltraTech Depot"}
                  value={retParty}
                  onChange={(e) => setRetParty(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Stock Item *</label>
                  <ModernSelect
                    required
                    value={retItemId || String(data.inventory[0]?.id || "")}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRetItemId(val);
                      const picked = data.inventory.find((i) => String(i.id) === val);
                      const q = Number(retQty) || 0;
                      if (picked && q > 0) setRetRefund(String(q * picked.unitCost));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    {data.inventory.length === 0 ? (
                      <option value="">No stock items available</option>
                    ) : (
                      data.inventory.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.currentStock} {i.unit})
                        </option>
                      ))
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Qty *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="5"
                    value={retQty}
                    onChange={(e) => {
                      const qVal = e.target.value;
                      setRetQty(qVal);
                      const picked =
                        data.inventory.find((i) => String(i.id) === retItemId) || data.inventory[0];
                      const q = Number(qVal) || 0;
                      if (picked && q > 0) setRetRefund(String(q * picked.unitCost));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Return Date *</label>
                  <input
                    type="date"
                    required
                    value={retDate}
                    onChange={(e) => setRetDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Refund / Adjustment (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Auto calculated"
                    value={retRefund}
                    onChange={(e) => setRetRefund(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reason</label>
                  <input
                    type="text"
                    value={retReason}
                    onChange={(e) => setRetReason(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800"
                >
                  Confirm Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PARTIAL OR FULL SUPPLIER PAYMENT (VENDOR KHATA) */}
      {modalOpen === "supplier_payment" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-950 text-base">
                  {isSimpleMode ? "Pay Supplier Balance (Dena Hai Jama)" : "Record Supplier Payment"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pay partial installment or settle full remaining bill balance
                </p>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSupplierPayment} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pending Supplier Bill *</label>
                <ModernSelect
                  required
                  value={supPoId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSupPoId(id);
                    const found = data.purchases.find((p) => String(p.id) === id);
                    if (found) {
                      setSupPayAmt(String(Math.max(0, found.totalAmount - (found.paidAmount || 0))));
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {data.purchases.filter((p) => p.paymentStatus !== "paid").length === 0 ? (
                    <option value="">All supplier bills are paid!</option>
                  ) : (
                    data.purchases
                      .filter((p) => p.paymentStatus !== "paid")
                      .map((po) => {
                        const rem = Math.max(0, po.totalAmount - (po.paidAmount || 0));
                        return (
                          <option key={po.id} value={po.id}>
                            {po.poNumber} • {po.vendorName} (Due: ₹{rem.toLocaleString("en-IN")})
                          </option>
                        );
                      })
                  )}
                </ModernSelect>
              </div>

              {(() => {
                const selectedPo = data.purchases.find((p) => String(p.id) === supPoId);
                if (!selectedPo) return null;
                const alreadyPaid = selectedPo.paidAmount || 0;
                const remaining = Math.max(0, selectedPo.totalAmount - alreadyPaid);
                return (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Bill Total</span>
                      <b className="text-slate-900">₹{selectedPo.totalAmount.toLocaleString("en-IN")}</b>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Paid So Far</span>
                      <b className="text-emerald-700">₹{alreadyPaid.toLocaleString("en-IN")}</b>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Remaining</span>
                      <b className="text-red-700">₹{remaining.toLocaleString("en-IN")}</b>
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Amount Paying Now (₹) *</label>
                  {(() => {
                    const selectedPo = data.purchases.find((p) => String(p.id) === supPoId);
                    if (!selectedPo) return null;
                    const rem = Math.max(0, selectedPo.totalAmount - (selectedPo.paidAmount || 0));
                    return (
                      <button
                        type="button"
                        onClick={() => setSupPayAmt(String(rem))}
                        className="text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        Pay Full ₹{rem.toLocaleString("en-IN")}
                      </button>
                    );
                  })()}
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  value={supPayAmt}
                  onChange={(e) => setSupPayAmt(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={supPayDate}
                    onChange={(e) => setSupPayDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode *</label>
                  <ModernSelect
                    value={supPayMode}
                    onChange={(e) => setSupPayMode(e.target.value as "UPI" | "CASH" | "BANK")}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="CASH">Cash (Nagad)</option>
                    <option value="BANK">Bank Transfer / NEFT</option>
                  </ModernSelect>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RECEIVE CUSTOMER UDHAR PAYMENT (JAMA) */}
      {modalOpen === "customer_payment" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-950 text-base">
                  {isSimpleMode ? "Receive Customer Payment (Udhar Jama)" : "Record Customer Payment"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Settle partial installment or full due balance against pending invoices &amp; Khata bills
                </p>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Math.abs(Number(custPayAmt) || 0);
                if (!custPayName.trim() || amt <= 0) {
                  showToast("Select a customer and enter payment amount.");
                  return;
                }
                handleReceiveCustomerPayment?.({
                  customerName: custPayName.trim(),
                  amount: amt,
                  paymentMode: custPayMode,
                  paymentDate: custPayDate || new Date().toISOString().split("T")[0],
                });
              }}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer with Pending Due *</label>
                <ModernSelect
                  required
                  value={custPayName}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCustPayName(name);
                    const matched = customerUdharParties.find((c) => c.name === name);
                    if (matched) setCustPayAmt(String(Math.max(0, Math.round(matched.dueAmount))));
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {customerUdharParties.filter((c) => c.dueAmount > 0).length === 0 && !selectedCustomerForPay?.name ? (
                    <option value="">All customers are settled!</option>
                  ) : (
                    <>
                      <option value="">-- Select Customer --</option>
                      {customerUdharParties
                        .filter((c) => c.dueAmount > 0 || c.name === custPayName)
                        .map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name} (Due: ₹{c.dueAmount.toLocaleString("en-IN")})
                          </option>
                        ))}
                    </>
                  )}
                </ModernSelect>
              </div>

              {(() => {
                const picked = customerUdharParties.find(
                  (c) => c.name.toLowerCase() === custPayName.trim().toLowerCase()
                );
                if (!picked) return null;
                return (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-amber-800 uppercase font-bold block">Total Pending Due</span>
                      <b className="text-base text-red-700 font-extrabold">
                        ₹{picked.dueAmount.toLocaleString("en-IN")}
                      </b>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustPayAmt(String(Math.max(0, Math.round(picked.dueAmount))))}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100"
                    >
                      Collect Full ₹{picked.dueAmount.toLocaleString("en-IN")}
                    </button>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Received (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={custPayAmt}
                    onChange={(e) => setCustPayAmt(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Received Via</label>
                  <ModernSelect
                    value={custPayMode}
                    onChange={(e) => setCustPayMode(e.target.value as "UPI" | "CASH" | "BANK")}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="UPI">UPI (GPay / PhonePe)</option>
                    <option value="CASH">Cash Counter</option>
                    <option value="BANK">Bank Transfer / Cheque</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={custPayDate}
                    onChange={(e) => setCustPayDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 shadow-sm"
                >
                  {isSimpleMode ? "Save Payment (Jama)" : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Native Quick-Create Bottom Action Sheet */}
      {quickAddSheetOpen && (
        <div
          onClick={() => setQuickAddSheetOpen(false)}
          className="md:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3.5 animate-crm-sheet-up"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">
                  {isSimpleMode ? "Quick Add (Naya Entry Karein)" : "Quick Create Action"}
                </h3>
                <p className="text-[11px] text-slate-500">Tap any action to open immediately</p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAddSheetOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left">
              {data.businessProfile?.accountType === "product_based" ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("pos_bill");
                    }}
                    className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "New POS Bill" : "Counter POS Bill"}</div>
                      <div className="text-[10px] text-emerald-700 truncate">Quick retail slip</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("sale");
                    }}
                    className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Tax Invoice</div>
                      <div className="text-[10px] text-blue-700 truncate">B2B / GST party bill</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("inventory");
                    }}
                    className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Stock (Maal)" : "Add Product / SKU"}</div>
                      <div className="text-[10px] text-amber-800 truncate">Update catalog</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("purchase");
                    }}
                    className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Purchase (Kharid)" : "Restock Purchase"}</div>
                      <div className="text-[10px] text-indigo-700 truncate">Log supplier PO</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("expense");
                    }}
                    className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Kharch" : "Log Expense"}</div>
                      <div className="text-[10px] text-rose-700 truncate">Rent, freight, bills</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("staff");
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Mark Hajri" : "Staff Attendance"}</div>
                      <div className="text-[10px] text-slate-600 truncate">Today&apos;s present/absent</div>
                    </div>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("sale");
                    }}
                    className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "New Bill" : "Client / RA Bill"}</div>
                      <div className="text-[10px] text-emerald-700 truncate">Create site invoice</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("dpr");
                    }}
                    className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Daily Site DPR</div>
                      <div className="text-[10px] text-blue-700 truncate">Work &amp; labor update</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("staff");
                    }}
                    className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Mark Hajri" : "Site Attendance"}</div>
                      <div className="text-[10px] text-indigo-700 truncate">Workers &amp; overtime</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("purchase");
                    }}
                    className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Material PO</div>
                      <div className="text-[10px] text-amber-800 truncate">Order from vendor</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("expense");
                    }}
                    className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Kharch" : "Site Expense"}</div>
                      <div className="text-[10px] text-rose-700 truncate">Diesel, rent, travel</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("inventory");
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Add Store Item</div>
                      <div className="text-[10px] text-slate-600 truncate">Stock &amp; materials</div>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Quick-Create Action Button (hidden on chat/WhatsApp screens so Send isn't blocked) */}
      {activeView !== "ai_chat" && activeView !== "whatsapp" && (
        <button
          type="button"
          onClick={() => setQuickAddSheetOpen(true)}
          title="Quick Add Action"
          aria-label="Quick Add Action"
          className="md:hidden fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] right-3.5 z-40 w-[52px] h-[52px] rounded-[18px] bg-[#0B1220] text-white shadow-[0_12px_28px_rgba(11,18,32,0.38)] flex items-center justify-center hover:bg-slate-800 active:scale-95 transition"
        >
          <Plus className="w-6 h-6 stroke-[2]" />
        </button>
      )}

      {/* Fixed Native-Style 6-Tab Mobile App Bottom Navigation (non-scrolling, zero badge clipping) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200/90 px-1.5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] grid grid-cols-6 items-center shadow-[0_-6px_24px_rgba(15,23,42,0.06)] select-none"
      >
        {(data.businessProfile?.accountType === "product_based"
          ? [
            { key: "overview" as DashboardViewKey, label: "Home", icon: <LayoutGrid className="w-5 h-5" /> },
            { key: "shops" as DashboardViewKey, label: "Shops", icon: <Store className="w-5 h-5" /> },
            { key: "inventory" as DashboardViewKey, label: "Stock", icon: <Warehouse className="w-5 h-5" /> },
            { key: "sales" as DashboardViewKey, label: isSimpleMode ? "Bikri" : "Sales", icon: <Receipt className="w-5 h-5" /> },
            { key: "ai_chat" as DashboardViewKey, label: "AI", icon: <Bot className="w-5 h-5" /> },
            { key: "approvals" as DashboardViewKey, label: "Approvals", icon: <ShieldAlert className="w-5 h-5" />, badge: pendingApprovalsCount },
          ]
          : [
            { key: "overview" as DashboardViewKey, label: "Home", icon: <LayoutGrid className="w-5 h-5" /> },
            { key: "sites" as DashboardViewKey, label: "Sites", icon: <HardHat className="w-5 h-5" /> },
            { key: "inventory" as DashboardViewKey, label: "Stock", icon: <Warehouse className="w-5 h-5" /> },
            { key: "sales" as DashboardViewKey, label: isSimpleMode ? "Bikri" : "Sales", icon: <Receipt className="w-5 h-5" /> },
            { key: "ai_chat" as DashboardViewKey, label: "AI", icon: <Bot className="w-5 h-5" /> },
            { key: "approvals" as DashboardViewKey, label: "Approvals", icon: <ShieldAlert className="w-5 h-5" />, badge: pendingApprovalsCount },
          ]
        ).map((tab) => {
          const isActive = activeView === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              data-active={isActive ? "true" : "false"}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveView(tab.key)}
              className="flex items-center justify-center min-w-0 focus:outline-none"
            >
              <span
                className={`relative flex flex-col items-center justify-center gap-1 w-full max-w-[58px] h-[54px] rounded-[24px] text-[10px] leading-none transition-all active:scale-95 ${isActive
                  ? "bg-[#0B1220] text-white font-bold shadow-[0_6px_16px_rgba(11,18,32,0.28)]"
                  : "text-slate-500 font-semibold hover:text-slate-900"
                  }`}
              >
                {tab.icon}
                <span className="leading-none whitespace-nowrap">{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="absolute -top-0.5 right-0 min-w-[20px] h-[20px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white">
                    {tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
