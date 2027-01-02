export type UserRole = "owner" | "project_manager" | "manager" | "site_engineer" | "supervisor";

export type BusinessAccountType = "service_based" | "product_based";
export type BusinessSize = "small_local" | "mid_enterprise";
export type BusinessSubType = "retail_wholesale" | "manufacturing";
export type ShopBranchType =
  | "retail_shop"
  | "showroom"
  | "manufacturing_unit"
  | "workshop_assembly"
  | "wholesale_depot";

export const BRANCH_TYPE_OPTIONS: Array<{
  value: ShopBranchType;
  label: string;
  shortLabel: string;
  codePrefix: string;
  managerLabel: string;
  statusText: string;
  actionText: string;
  namePlaceholder: string;
  locationPlaceholder: string;
  isManufacturing: boolean;
}> = [
  {
    value: "retail_shop",
    label: "Retail Shop / Counter",
    shortLabel: "Retail Shop",
    codePrefix: "SHP",
    managerLabel: "Counter Manager",
    statusText: "POS Terminal Live",
    actionText: "+ Create Counter Bill",
    namePlaceholder: "e.g. Dammerz Hardware & Cement Hub",
    locationPlaceholder: "e.g. Sohna Road Main Market",
    isManufacturing: false,
  },
  {
    value: "showroom",
    label: "Showroom / Display Center",
    shortLabel: "Showroom",
    codePrefix: "SHW",
    managerLabel: "Showroom Manager",
    statusText: "Showroom POS Live",
    actionText: "+ Create Counter Bill",
    namePlaceholder: "e.g. Dammerz Bath & Tile Studio",
    locationPlaceholder: "e.g. MG Road Marble Market",
    isManufacturing: false,
  },
  {
    value: "manufacturing_unit",
    label: "Manufacturing Unit / Factory",
    shortLabel: "Factory / Plant",
    codePrefix: "MFG",
    managerLabel: "Plant / Unit Head",
    statusText: "Production Unit Live",
    actionText: "+ Log Dispatch / Sale",
    namePlaceholder: "e.g. Manesar Fabrication & Steel Plant",
    locationPlaceholder: "e.g. IMT Manesar Sector 8 Plot 42",
    isManufacturing: true,
  },
  {
    value: "workshop_assembly",
    label: "Workshop / Assembly Unit",
    shortLabel: "Workshop",
    codePrefix: "WRK",
    managerLabel: "Workshop Lead",
    statusText: "Workshop Active",
    actionText: "+ Log Output / Sale",
    namePlaceholder: "e.g. Okhla Modular Wood & Grill Workshop",
    locationPlaceholder: "e.g. Okhla Industrial Estate Phase II",
    isManufacturing: true,
  },
  {
    value: "wholesale_depot",
    label: "Wholesale Depot / Distributor",
    shortLabel: "Wholesale Depot",
    codePrefix: "DEP",
    managerLabel: "Depot Manager",
    statusText: "Depot Dispatch Live",
    actionText: "+ Create Dispatch Bill",
    namePlaceholder: "e.g. Faridabad Bulk Material Depot",
    locationPlaceholder: "e.g. Mathura Road Industrial Yard",
    isManufacturing: false,
  },
];

export function getBranchMeta(branchType?: ShopBranchType) {
  return (
    BRANCH_TYPE_OPTIONS.find((opt) => opt.value === branchType) ||
    BRANCH_TYPE_OPTIONS[0]
  );
}

export const STOCK_CATEGORIES = [
  "General Store",
  "Finished Goods",
  "Raw Material",
  "FMCG & Kirana",
  "Electronics & Appliances",
  "Garments & Textiles",
  "Hardware & Tools",
  "Packaging",
  "Pharma & Medical",
  "Furniture & Decor",
  "Paints & Sanitary",
  "Electrical",
  "Plumbing",
  "Cement",
  "Steel",
  "Bricks",
  "Aggregates",
  "Spare Parts",
] as const;

export const EXPENSE_CATEGORIES = [
  "Shop / Godown Rent",
  "Electricity & Water",
  "Transport / Freight",
  "Staff Salary & Welfare",
  "Repairs & Maintenance",
  "Other Petty Expense",
] as const;

export interface BusinessProfile {
  companyName: string;
  ownerName: string;
  gstin: string;
  phone: string;
  email: string;
  address?: string;
  city: string;
  state: string;
  accountType: BusinessAccountType;
  businessSize?: BusinessSize;
  businessSubType?: BusinessSubType;
  industryCategory: string;
  subscriptionTier: string;
  onboardingCompleted: boolean;
  paymentStatus?: "active" | "pending" | "trial";
  lastPaymentTxnId?: string;
  lastPaymentMihPayId?: string;
  lastPaymentAmount?: number;
  lastPaymentAt?: string;
}

export const defaultBusinessProfile: BusinessProfile = {
  companyName: "Dammerz Infra & Enterprises",
  ownerName: "Vikram Malhotra",
  gstin: "07AABCM1234F1Z9",
  phone: "",
  email: "owner@dammerz.in",
  city: "Gurugram",
  state: "Haryana",
  accountType: "service_based",
  businessSize: "mid_enterprise",
  industryCategory: "Civil Construction & Contracting",
  subscriptionTier: "tier2_6999",
  onboardingCompleted: false,
};

export interface UserAccount {
  id: number;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  assignedSite: string;
  phone: string;
  status: "active" | "disabled";
  createdAt: string;
}

export const defaultOwnerAccount: UserAccount = {
  id: 1,
  name: "Vikram Malhotra",
  username: "owner@dammerz.in",
  password: "admin123",
  role: "owner",
  assignedSite: "All Sites & Head Office",
  phone: "+91 98112 34567",
  status: "active",
  createdAt: "2026-01-01",
};

export interface BillPaymentEntry {
  id: number;
  date: string;
  amount: number;
  mode: "CASH" | "UPI" | "CARD" | "BANK";
  note?: string;
}

export interface StockRateBatch {
  id: number;
  date: string;
  quantity: number;
  unitCost: number;
  poNumber?: string;
  vendorName?: string;
}

export interface PurchaseLineItem {
  inventoryItemId: number;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost: number;
  rateAction?: "separate_batch" | "update_rate" | "new_product";
}

export interface SaleCollectibleFields {
  totalAmount: number;
  paidAmount?: number;
  retentionHeld?: number;
  retentionReleased?: boolean;
  tdsDeducted?: number;
  paymentStatus?: "paid" | "partial" | "unpaid";
}

/** Net collectible cash receivable on an invoice after prior payments, unreleased DLP retention, and client TDS. */
export function getSaleCollectibleDue(sale: SaleCollectibleFields): number {
  if (sale.paymentStatus === "paid") return 0;
  const retention = !sale.retentionReleased ? sale.retentionHeld || 0 : 0;
  const tds = sale.tdsDeducted || 0;
  return Math.max(0, sale.totalAmount - (sale.paidAmount || 0) - retention - tds);
}

/** Remaining credit / udhar due on a POS shop bill (handles both full credit and partial paid bills). */
export function getShopSaleCreditDue(bill: {
  paymentMode: "UPI" | "CASH" | "CARD" | "CREDIT";
  totalAmount: number;
  paidAmount?: number;
}): number {
  if (bill.paymentMode !== "CREDIT") return 0;
  return Math.max(0, bill.totalAmount - (bill.paidAmount || 0));
}

export interface MockState {
  sites: Array<{
    id: number;
    name: string;
    code: string;
    clientName: string;
    location: string;
    city: string;
    state: string;
    budget: number;
    spent: number;
    status: "in_progress" | "planning" | "completed" | "on_hold";
    progressPercent: number;
    managerName: string;
    activeLabor: number;
  }>;
  inventory: Array<{
    id: number;
    siteId: number;
    siteName: string;
    warehouseId?: number;
    warehouseName?: string;
    hsnCode?: string;
    batchNo?: string;
    storageBay?: string;
    name: string;
    category: string;
    unit: string;
    currentStock: number;
    minThreshold: number;
    unitCost: number;
    rateBatches?: StockRateBatch[];
    lastRestocked?: string;
    status: "healthy" | "low_stock" | "critical";
  }>;
  staff: Array<{
    id: number;
    siteId: number;
    siteName: string;
    name: string;
    roleType: "monthly_staff" | "daily_labor" | "contractor_team";
    trade: string;
    phone: string;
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
    onboardingStatus?: "in_progress" | "completed";
    linkedUserId?: number;
    salaryType?: "daily_wage" | "monthly" | "theka";
    thekaTitle?: string;
    thekaAmount?: number;
    thekaEntries?: Array<{
      id: number;
      thekaNo?: string;
      date: string;
      description: string;
      amount: number;
      status?: "active" | "completed";
    }>;
    dailyWage?: number;
    monthlySalary?: number;
    advancePaid?: number;
    overtimePay?: number;
    salaryPaid?: number;
    salaryPayments?: Array<{
      id: number;
      date: string;
      type: "salary" | "kharch" | "overtime";
      amount: number;
      paymentMode?: "CASH" | "UPI" | "BANK";
      note?: string;
      thekaId?: number;
    }>;
    attendanceToday: "present" | "absent" | "half_day" | "unmarked";
    attendanceLog?: Record<string, "present" | "half_day" | "absent">;
  }>;
  sales: Array<{
    id: number;
    siteId: number;
    siteName: string;
    invoiceNumber: string;
    clientName: string;
    clientBusinessName?: string;
    clientPhone?: string;
    clientAddress?: string;
    clientGstin?: string;
    billType?: "tax_invoice" | "ra_bill" | "milestone" | "amc";
    workDescription?: string;
    itemsSummary?: string;
    lineItems?: Array<{
      inventoryItemId: number;
      name: string;
      quantity: number;
      unit: string;
      unitPrice: number;
    }>;
    gstRatePct?: number;
    amount: number;
    taxGst: number;
    totalAmount: number;
    retentionHeld?: number;
    retentionReleased?: boolean;
    tdsDeducted?: number;
    paidAmount?: number;
    partialMode?: "CASH" | "UPI" | "CARD";
    partialPaidDate?: string;
    paymentHistory?: BillPaymentEntry[];
    paymentStatus: "paid" | "partial" | "unpaid";
    billDate?: string;
    dueDate: string;
  }>;
  purchases: Array<{
    id: number;
    siteId: number;
    siteName: string;
    poNumber: string;
    purchaseDate?: string;
    category?: string;
    vendorName: string;
    vendorGstin: string;
    itemsSummary: string;
    lineItems?: PurchaseLineItem[];
    totalAmount: number;
    paidAmount?: number;
    lastPaymentDate?: string;
    paymentHistory?: Array<{
      id: string;
      date: string;
      amount: number;
      mode: "UPI" | "CASH" | "BANK";
      note?: string;
    }>;
    updateUnitCost?: boolean;
    restockItemId?: number;
    restockQuantity?: number;
    restocked?: boolean;
    paymentStatus: "paid" | "pending" | "advance_paid";
    deliveryStatus: "ordered" | "in_transit" | "delivered";
  }>;
  vendors: Array<{
    id: number;
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    gstin: string;
    category: string;
    city: string;
    rating: number;
    totalOrdersInr: number;
  }>;
  tenders: Array<{
    id: number;
    title: string;
    tenderNumber: string;
    authority: string;
    estimatedValue: number;
    emdAmount: number;
    deadline: string;
    status: "draft" | "submitted" | "technical_eval" | "awarded" | "rejected";
  }>;
  dailyReports: Array<{
    id: number;
    siteId: number;
    siteName: string;
    date: string;
    weather: string;
    laborCount: number;
    machineryActive: string;
    workCompleted: string;
    blockers: string;
    engineerName: string;
    approvalStatus: "approved" | "pending";
  }>;
  approvalQueue: Array<{
    id: number;
    entityType:
      | "inventory_log"
      | "attendance"
      | "daily_progress"
      | "purchase_order"
      | "sales"
      | "site_expense"
      | "staff_payment"
      | "staff_theka"
      | "staff_create";
    siteId: number;
    siteName: string;
    submitterName: string;
    submitterRole: string;
    rawAiInput: string;
    summary: string;
    details: Record<string, unknown>;
    aiConfidence: number;
    status: "pending" | "approved" | "rejected";
    timestamp: string;
  }>;
  marketingLeads: Array<{
    id: number;
    companyName: string;
    source: "google_research" | "indiamart";
    contactPerson: string;
    phone: string;
    city: string;
    requirement: string;
    estimatedBudgetInr: number;
    leadScore: number;
    status: "new" | "calling_queued" | "call_completed" | "interested";
  }>;
  aiCalls: Array<{
    id: number;
    leadName: string;
    phone: string;
    durationSec: number;
    sentiment: "highly_interested" | "warm" | "neutral";
    pitchSummary: string;
    transcriptSnippet: string;
    nextAction: string;
    date: string;
  }>;
  metaAds: Array<{
    id: number;
    campaignName: string;
    prompt: string;
    targetAudience: string;
    dailyBudgetInr: number;
    status: "published" | "draft" | "ready_for_review";
    impressions: number;
    clicks: number;
    leadsGenerated: number;
    costPerLeadInr: number;
  }>;
  warehouses: Array<{
    id: number;
    name: string;
    code: string;
    type: "central_hub" | "site_store";
    location: string;
    city: string;
    managerName: string;
    contactPhone: string;
    capacitySqft: number;
  }>;
  stockTransfers: Array<{
    id: number;
    transferNo: string;
    fromLocation: string;
    toLocation: string;
    itemName: string;
    quantity: number;
    unit: string;
    transferDate: string;
    status: "dispatched" | "in_transit" | "received";
    vehicleNo: string;
    challanNo: string;
    driverPhone?: string;
  }>;
  goodsReceiptNotes: Array<{
    id: number;
    grnNo: string;
    poNumber: string;
    vendorName: string;
    destination: string;
    itemName: string;
    quantity: number;
    unit: string;
    date: string;
    qcStatus: "passed" | "rejected" | "conditional";
    receivedBy: string;
    invoiceNo: string;
  }>;
  materialIssues: Array<{
    id: number;
    misNo: string;
    location: string;
    contractorOrGang: string;
    workPackage: string;
    itemName: string;
    quantity: number;
    unit: string;
    date: string;
    issuedBy: string;
  }>;
  journalVouchers: Array<{
    id: number;
    voucherNo: string;
    date: string;
    type: "sales" | "purchase" | "payment" | "receipt" | "journal";
    debitAccount: string;
    creditAccount: string;
    amount: number;
    narration: string;
    referenceDoc?: string;
  }>;
  tdsRecords: Array<{
    id: number;
    section: "194C" | "194J" | "194I";
    partyName: string;
    pan: string;
    billAmount: number;
    tdsRatePct: number;
    tdsAmount: number;
    status: "deducted" | "deposited";
    challanBSR?: string;
    date: string;
  }>;
  shops: Array<{
    id: number;
    name: string;
    code: string;
    branchType?: ShopBranchType;
    location: string;
    city: string;
    managerName: string;
    phone: string;
    monthlyTurnoverInr: number;
    status: "active" | "inactive";
  }>;
  shopSales: Array<{
    id: number;
    shopId: number;
    shopName: string;
    billNumber: string;
    customerName: string;
    customerBusinessName?: string;
    customerPhone: string;
    customerAddress?: string;
    customerGstin?: string;
    gstRatePct?: number;
    itemsSummary: string;
    lineItems?: Array<{
      inventoryItemId: number;
      name: string;
      quantity: number;
      unit: string;
      unitPrice: number;
    }>;
    paymentMode: "UPI" | "CASH" | "CARD" | "CREDIT";
    paidAmount?: number;
    partialMode?: "UPI" | "CASH" | "CARD";
    partialPaidDate?: string;
    paymentHistory?: BillPaymentEntry[];
    taxGst: number;
    totalAmount: number;
    date: string;
  }>;
  customerOrders?: Array<{
    id: number;
    orderNumber: string;
    shopId: number;
    shopName: string;
    customerName: string;
    customerBusinessName?: string;
    customerPhone: string;
    customerGstin?: string;
    deliveryAddress: string;
    itemsSummary: string;
    inventoryItemId?: number;
    quantity?: number;
    lineItems?: Array<{
      inventoryItemId: number;
      name: string;
      quantity: number;
      unit: string;
      unitPrice: number;
    }>;
    totalAmount: number;
    paymentStatus: "paid" | "unpaid" | "cod";
    orderStatus: "new_order" | "packed" | "dispatched" | "delivered" | "cancelled";
    orderDate: string;
    deliveryDate?: string;
    channel: "Walk-In" | "WhatsApp" | "Phone Call" | "Counter";
    convertedToInvoice?: string;
  }>;
  expenses?: Array<{
    id: number;
    title: string;
    category: string;
    amount: number;
    paymentMode: "CASH" | "UPI" | "BANK";
    date: string;
    branchName?: string;
    note?: string;
  }>;
  quotations?: Array<{
    id: number;
    quoteNumber: string;
    customerName: string;
    customerPhone: string;
    validUntil: string;
    itemsSummary: string;
    inventoryItemId?: number;
    quantity?: number;
    totalAmount: number;
    status: "draft" | "sent" | "accepted" | "converted";
    createdDate: string;
    convertedToBill?: string;
  }>;
  stockReturns?: Array<{
    id: number;
    returnNumber: string;
    returnType: "sales_return" | "purchase_return";
    partyName: string;
    itemName: string;
    inventoryItemId?: number;
    quantity: number;
    unit: string;
    refundAmount: number;
    reason: string;
    date: string;
  }>;
  siteVariations?: Array<{
    id: number;
    siteId: number;
    siteName: string;
    kind: "extra_work" | "snag_task";
    title: string;
    amount: number;
    status: "pending" | "done" | "billed";
    date: string;
  }>;
  users: UserAccount[];
  businessProfile: BusinessProfile;
}

// Clean production state without demo records (retains Owner login so access is never lost)
export const initialMockState: MockState = {
  sites: [],
  inventory: [],
  staff: [],
  sales: [],
  purchases: [],
  vendors: [],
  tenders: [],
  dailyReports: [],
  approvalQueue: [],
  marketingLeads: [],
  aiCalls: [],
  metaAds: [],
  warehouses: [],
  stockTransfers: [],
  goodsReceiptNotes: [],
  materialIssues: [],
  journalVouchers: [],
  tdsRecords: [],
  shops: [],
  shopSales: [],
  customerOrders: [],
  expenses: [],
  quotations: [],
  stockReturns: [],
  users: [defaultOwnerAccount],
  businessProfile: defaultBusinessProfile,
};

// Optional sample template for testing
export const sampleTemplateState: MockState = {
  sites: [
    {
      id: 1,
      name: "CyberCity Commercial Tower B",
      code: "SITE-DEL-01",
      clientName: "DLF Commercial Assets Ltd",
      location: "Golf Course Road, Sector 42",
      city: "Gurugram",
      state: "Haryana",
      budget: 185000000,
      spent: 94200000,
      status: "in_progress",
      progressPercent: 58,
      managerName: "Vikram Malhotra",
      activeLabor: 74,
    },
    {
      id: 2,
      name: "Apex Green Valley Luxury Towers",
      code: "SITE-NOI-04",
      clientName: "Apex Infratech Group",
      location: "Sector 150 Expressway",
      city: "Noida",
      state: "Uttar Pradesh",
      budget: 320000000,
      spent: 142000000,
      status: "in_progress",
      progressPercent: 44,
      managerName: "Rajeshwar Sharma",
      activeLabor: 110,
    },
  ],
  inventory: [
    {
      id: 101,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      warehouseId: 1,
      warehouseName: "Central Warehouse & Yard - Manesar",
      hsnCode: "2523",
      batchNo: "UT-NOV26-088",
      storageBay: "Bay C-04",
      name: "UltraTech Super Cement (53 Grade)",
      category: "Cement",
      unit: "Bags",
      currentStock: 850,
      minThreshold: 200,
      unitCost: 385,
      status: "healthy",
    },
    {
      id: 102,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      warehouseId: 2,
      warehouseName: "CyberCity Site Store",
      hsnCode: "7214",
      batchNo: "JSW-550-B02",
      storageBay: "Yard Open Yard 1",
      name: "JSW Neosteel Fe-550D TMT Bars (16mm)",
      category: "Steel",
      unit: "Tons",
      currentStock: 42,
      minThreshold: 15,
      unitCost: 54500,
      status: "healthy",
    },
    {
      id: 103,
      siteId: 2,
      siteName: "Apex Green Valley Luxury Towers",
      warehouseId: 3,
      warehouseName: "Sector 150 Site Store",
      hsnCode: "6802",
      batchNo: "RIV-DEL-441",
      storageBay: "Agg Bay 2",
      name: "Washed River Coarse Sand (Zone II)",
      category: "Aggregates",
      unit: "Tons",
      currentStock: 120,
      minThreshold: 50,
      unitCost: 1450,
      status: "healthy",
    },
  ],
  staff: [
    {
      id: 201,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      name: "Er. Rahul Verma",
      roleType: "monthly_staff",
      trade: "Senior Project Engineer",
      phone: "+91 98112 43210",
      monthlySalary: 75000,
      attendanceToday: "unmarked",
    },
    {
      id: 202,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      name: "Ramsevak Mistri & Gang (18 Masons)",
      roleType: "daily_labor",
      trade: "Master Mason (Raj Mistri)",
      phone: "+91 98765 11223",
      dailyWage: 750,
      attendanceToday: "unmarked",
    },
  ],
  sales: [
    {
      id: 301,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      invoiceNumber: "RA-202611-01",
      clientName: "DLF Commercial Assets Ltd",
      billType: "ra_bill",
      workDescription: "RA Bill 01 — Structural Slab, Columns & MEP Conduits (Floors 1-4)",
      amount: 4500000,
      taxGst: 810000,
      totalAmount: 5310000,
      retentionHeld: 225000,
      retentionReleased: false,
      tdsDeducted: 90000,
      paymentStatus: "paid",
      dueDate: "2026-12-15",
    },
    {
      id: 302,
      siteId: 2,
      siteName: "Apex Green Valley Luxury Towers",
      invoiceNumber: "MIL-202611-02",
      clientName: "Apex Infratech Group",
      billType: "milestone",
      workDescription: "Milestone 02 — Substructure Piling & Basement Waterproofing",
      amount: 3200000,
      taxGst: 576000,
      totalAmount: 3776000,
      retentionHeld: 160000,
      retentionReleased: false,
      tdsDeducted: 64000,
      paymentStatus: "unpaid",
      dueDate: "2026-12-28",
    },
  ],
  purchases: [
    {
      id: 401,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      poNumber: "PO-2026-089",
      vendorName: "Jindal Steel & Power Ltd",
      vendorGstin: "07AAACJ1234F1Z8",
      itemsSummary: "50 Tons Fe550D TMT Steel Rebars",
      totalAmount: 2725000,
      paymentStatus: "paid",
      deliveryStatus: "delivered",
    },
    {
      id: 402,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      poNumber: "PO-2026-090",
      vendorName: "Shree Ji Traders & Building Materials",
      vendorGstin: "07AAACS5566G1Z2",
      itemsSummary: "1000 Bags UltraTech OPC 53 Grade Cement",
      totalAmount: 385000,
      paymentStatus: "pending",
      deliveryStatus: "delivered",
    },
  ],
  vendors: [
    {
      id: 501,
      name: "Jindal Steel & Power Ltd",
      contactPerson: "Alok Gupta (Regional Sales)",
      phone: "+91 98110 55443",
      email: "sales.delhi@jindalsteel.com",
      gstin: "07AAACJ1234F1Z8",
      category: "TMT Steel & Iron",
      city: "Delhi NCR",
      rating: 4.9,
      totalOrdersInr: 12400000,
    },
    {
      id: 502,
      name: "Shree Ji Traders & Building Materials",
      contactPerson: "Rakesh Agarwal",
      phone: "+91 98118 77665",
      email: "orders@shreejicement.com",
      gstin: "07AAACS5566G1Z2",
      category: "Cement & Aggregates",
      city: "Gurugram",
      rating: 4.8,
      totalOrdersInr: 4500000,
    },
  ],
  tenders: [
    {
      id: 1001,
      title: "NHAI Delhi-Gurugram Elevated Corridor Civil Package IV",
      tenderNumber: "NHAI/DEL/2026/09",
      authority: "NHAI",
      estimatedValue: 45000000,
      emdAmount: 450000,
      deadline: "2026-12-28",
      status: "submitted",
    },
  ],
  dailyReports: [
    {
      id: 1101,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      date: "2026-12-10",
      weather: "Clear / 24°C",
      laborCount: 42,
      machineryActive: "1 Tower Crane, 2 Concrete Mixers, 1 Bar Bending Unit",
      workCompleted: "4th floor slab reinforcement & conduit laying 85% completed; curing ongoing on 3rd floor.",
      blockers: "Awaiting 400 bags OPC 53 grade cement delivery tomorrow morning",
      engineerName: "Er. Rahul Verma",
      approvalStatus: "approved",
    },
  ],
  approvalQueue: [
    {
      id: 2011,
      entityType: "inventory_log",
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      submitterName: "Site Supervisor",
      submitterRole: "SUPERVISOR",
      rawAiInput: "Received 200 bags UltraTech Super Cement from Shree Ji Traders challan 4410",
      summary: "Inward 200 Bags UltraTech Super Cement (53 Grade)",
      details: {
        item: "UltraTech Super Cement (53 Grade)",
        quantity: 200,
        unit: "Bags",
        vendorName: "Shree Ji Traders",
      },
      aiConfidence: 0.96,
      status: "pending",
      timestamp: "10 mins ago",
    },
    {
      id: 2012,
      entityType: "attendance",
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      submitterName: "Er. Rahul Verma",
      submitterRole: "PROJECT MANAGER",
      rawAiInput: "Today 18 masons and 24 helpers present on Tower B slab work",
      summary: "Mark Attendance: 42 Workers Present at Tower B",
      details: {
        presentCount: 42,
        staffName: "Tower B Civil Gang",
      },
      aiConfidence: 0.94,
      status: "pending",
      timestamp: "25 mins ago",
    },
  ],
  marketingLeads: [],
  aiCalls: [],
  metaAds: [],
  warehouses: [
    {
      id: 1,
      name: "Central Warehouse & Yard - Manesar",
      code: "WH-HUB-01",
      type: "central_hub",
      location: "Plot 88, Sector 8 IMT Manesar",
      city: "Gurugram, Haryana",
      managerName: "Surender Singh (Chief Storekeeper)",
      contactPhone: "+91 98101 22334",
      capacitySqft: 45000,
    },
    {
      id: 2,
      name: "CyberCity Site Store & Shed",
      code: "WH-SITE-01",
      type: "site_store",
      location: "Basement Yard, Tower B, Sector 42",
      city: "Gurugram, Haryana",
      managerName: "Manoj Kumar (Site Store In-Charge)",
      contactPhone: "+91 98102 33445",
      capacitySqft: 8500,
    },
    {
      id: 3,
      name: "Sector 150 Expressway Site Store",
      code: "WH-SITE-02",
      type: "site_store",
      location: "Gate 2 Store Shed, Sector 150",
      city: "Noida, UP",
      managerName: "Deepak Yadav (Store Assistant)",
      contactPhone: "+91 98103 44556",
      capacitySqft: 12000,
    },
  ],
  stockTransfers: [
    {
      id: 601,
      transferNo: "MTN-202611-014",
      fromLocation: "Central Warehouse & Yard - Manesar",
      toLocation: "CyberCity Site Store & Shed",
      itemName: "UltraTech Super Cement (53 Grade)",
      quantity: 250,
      unit: "Bags",
      transferDate: "2026-11-22",
      status: "received",
      vehicleNo: "HR 55 AH 7890 (Tata 407)",
      challanNo: "DC-MAN-4412",
      driverPhone: "+91 98711 00991",
    },
    {
      id: 602,
      transferNo: "MTN-202611-015",
      fromLocation: "Central Warehouse & Yard - Manesar",
      toLocation: "Sector 150 Expressway Site Store",
      itemName: "JSW Neosteel Fe-550D TMT Bars (16mm)",
      quantity: 15,
      unit: "Tons",
      transferDate: "2026-11-24",
      status: "in_transit",
      vehicleNo: "UP 16 BT 3341 (10-Wheeler Trailer)",
      challanNo: "DC-MAN-4419",
      driverPhone: "+91 98712 11223",
    },
  ],
  goodsReceiptNotes: [
    {
      id: 701,
      grnNo: "GRN-202611-081",
      poNumber: "PO-2026-089",
      vendorName: "Jindal Steel & Power Ltd",
      destination: "Central Warehouse & Yard - Manesar",
      itemName: "Fe550D TMT Steel Rebars",
      quantity: 50,
      unit: "Tons",
      date: "2026-11-20",
      qcStatus: "passed",
      receivedBy: "Surender Singh",
      invoiceNo: "INV-JSPL-9921",
    },
  ],
  materialIssues: [
    {
      id: 801,
      misNo: "MIS-202611-102",
      location: "CyberCity Site Store & Shed",
      contractorOrGang: "Shree Ganesh Civil Subcontractors",
      workPackage: "4th Floor Structural Slab Pour",
      itemName: "UltraTech Super Cement (53 Grade)",
      quantity: 180,
      unit: "Bags",
      date: "2026-11-23",
      issuedBy: "Manoj Kumar",
    },
  ],
  journalVouchers: [
    {
      id: 901,
      voucherNo: "JV-202611-001",
      date: "2026-11-15",
      type: "sales",
      debitAccount: "Sundry Debtors (DLF Commercial Assets)",
      creditAccount: "Revenue - Civil Works (SAC 9954)",
      amount: 4500000,
      narration: "Billed RA Bill #4 for Tower B casting milestone with 18% GST",
      referenceDoc: "INV-202611-001",
    },
    {
      id: 902,
      voucherNo: "JV-202611-002",
      date: "2026-11-18",
      type: "purchase",
      debitAccount: "Raw Material Purchases - Steel (HSN 7214)",
      creditAccount: "Sundry Creditors (Jindal Steel & Power)",
      amount: 2725000,
      narration: "50 Tons TMT rebar received against PO-2026-089 with 2% TDS u/s 194C",
      referenceDoc: "PO-2026-089",
    },
    {
      id: 903,
      voucherNo: "JV-202611-003",
      date: "2026-11-21",
      type: "payment",
      debitAccount: "Sundry Creditors (Jindal Steel & Power)",
      creditAccount: "HDFC Current Account (A/c ...1234)",
      amount: 2670500,
      narration: "RTGS settlement after deducting 2% Section 194C TDS (₹54,500)",
      referenceDoc: "RTGS-HDFC-99120",
    },
  ],
  tdsRecords: [
    {
      id: 951,
      section: "194C",
      partyName: "Jindal Steel & Power Ltd",
      pan: "AAACJ1234F",
      billAmount: 2725000,
      tdsRatePct: 2.0,
      tdsAmount: 54500,
      status: "deducted",
      date: "2026-11-18",
    },
  ],
  shops: [
    {
      id: 1,
      name: "DAMMERZ Express Building Material & Sanitary Depot",
      code: "SHP-GUR-01",
      location: "Shop #14-16, Old Railway Road, Near Subhash Chowk",
      city: "Gurugram, Haryana",
      managerName: "Rajesh Bansal (Store Manager)",
      phone: "+91 98114 88776",
      monthlyTurnoverInr: 2850000,
      status: "active",
    },
    {
      id: 2,
      name: "DAMMERZ Sariya, Cement & Hardware Counter",
      code: "SHP-NOI-02",
      location: "Plot 42, Main Commercial Market, Barola",
      city: "Noida, UP",
      managerName: "Anil Sharma (Counter In-Charge)",
      phone: "+91 98115 99887",
      monthlyTurnoverInr: 1950000,
      status: "active",
    },
  ],
  shopSales: [
    {
      id: 1001,
      shopId: 1,
      shopName: "DAMMERZ Express Building Material & Sanitary Depot",
      billNumber: "POS-2026-0881",
      customerName: "Kailash Contractor (Sub-contractor)",
      customerPhone: "+91 98711 33221",
      itemsSummary: "50 Bags UltraTech Cement + 10 Bundles Binding Wire",
      paymentMode: "UPI",
      taxGst: 3850,
      totalAmount: 24500,
      date: "2026-11-25",
    },
    {
      id: 1002,
      shopId: 1,
      shopName: "DAMMERZ Express Building Material & Sanitary Depot",
      billNumber: "POS-2026-0882",
      customerName: "Sharma Villa Renovation (Self)",
      customerPhone: "+91 98100 44552",
      itemsSummary: "1000 Red Clay Bricks + 2 Bags White Cement",
      paymentMode: "CASH",
      taxGst: 1450,
      totalAmount: 11500,
      date: "2026-11-25",
    },
  ],
  customerOrders: [],
  users: [
    defaultOwnerAccount,
    {
      id: 2,
      name: "Er. Rahul Verma",
      username: "pm@dammerz.in",
      password: "pm123",
      role: "project_manager",
      assignedSite: "CyberCity Commercial Tower B",
      phone: "+91 98110 11223",
      status: "active",
      createdAt: "2026-02-10",
    },
    {
      id: 3,
      name: "Suresh Nair",
      username: "manager@dammerz.in",
      password: "mgr123",
      role: "manager",
      assignedSite: "Central Warehouse & Retail Depots",
      phone: "+91 98110 44556",
      status: "active",
      createdAt: "2026-03-01",
    },
    {
      id: 4,
      name: "Er. Amit Sharma",
      username: "engineer@dammerz.in",
      password: "eng123",
      role: "site_engineer",
      assignedSite: "Apex Green Valley Luxury Towers",
      phone: "+91 98711 22334",
      status: "active",
      createdAt: "2026-03-15",
    },
    {
      id: 5,
      name: "Rajesh Yadav",
      username: "supervisor@dammerz.in",
      password: "sup123",
      role: "supervisor",
      assignedSite: "CyberCity Commercial Tower B",
      phone: "+91 99100 55667",
      status: "active",
      createdAt: "2026-04-02",
    },
  ],
  businessProfile: {
    ...defaultBusinessProfile,
    companyName: "Malhotra Infra & Material Hub Pvt Ltd",
    onboardingCompleted: true,
  },
};

// Dedicated Product-Based Sample Template (Retail Shops, POS, Warehouses, Wholesale Sales & Restock POs)
export const productTemplateState: MockState = {
  ...initialMockState,
  shops: [
    {
      id: 1,
      name: "Malhotra Hardware & Cement Showroom",
      code: "SHP-GUR-01",
      branchType: "retail_shop",
      location: "Sohna Road Main Market",
      city: "Gurugram",
      managerName: "Anil Sharma",
      phone: "+91 98110 22334",
      monthlyTurnoverInr: 3200000,
      status: "active",
    },
    {
      id: 2,
      name: "Sector 18 Tiles, Paint & Sanitary Hub",
      code: "SHW-NOI-02",
      branchType: "showroom",
      location: "Plot 14, Marble & Tile Market",
      city: "Noida",
      managerName: "Deepak Verma",
      phone: "+91 98115 99887",
      monthlyTurnoverInr: 2450000,
      status: "active",
    },
    {
      id: 3,
      name: "Manesar Fabrication & Precast Plant",
      code: "MFG-MNS-01",
      branchType: "manufacturing_unit",
      location: "IMT Manesar Sector 8, Plot 42",
      city: "Gurugram",
      managerName: "Suresh Yadav",
      phone: "+91 98118 77665",
      monthlyTurnoverInr: 4200000,
      status: "active",
    },
  ],
  shopSales: [
    {
      id: 2001,
      shopId: 1,
      shopName: "Malhotra Hardware & Cement Showroom",
      billNumber: "POS-2026-1041",
      customerName: "Ramesh Interior & Hardware",
      customerPhone: "+91 98711 33221",
      itemsSummary: "60 Bags UltraTech Weather Plus + 4 Buckets Asian Paints Apex 20L",
      paymentMode: "UPI",
      taxGst: 7627,
      totalAmount: 50000,
      date: "2026-12-04",
    },
    {
      id: 2002,
      shopId: 2,
      shopName: "Sector 18 Tiles, Paint & Sanitary Hub",
      billNumber: "POS-2026-1042",
      customerName: "Walk-In Homeowner (Mr. Kapoor)",
      customerPhone: "+91 98100 44552",
      itemsSummary: "45 Boxes Kajaria Vitrified Tiles 2x2 + Adhesive Bags",
      paymentMode: "CARD",
      taxGst: 9458,
      totalAmount: 62000,
      date: "2026-12-04",
    },
    {
      id: 2003,
      shopId: 1,
      shopName: "Malhotra Hardware & Cement Showroom",
      billNumber: "POS-2026-1043",
      customerName: "Shree Balaji Contractor",
      customerPhone: "+91 99100 88776",
      itemsSummary: "35 CPVC Brass Elbows + 120ft Astral Pipes",
      paymentMode: "CASH",
      taxGst: 2822,
      totalAmount: 18500,
      date: "2026-12-04",
    },
  ],
  customerOrders: [
    {
      id: 3001,
      orderNumber: "ORD-2026-201",
      shopId: 1,
      shopName: "Malhotra Hardware & Cement Showroom",
      customerName: "Gupta Builders & Interiors",
      customerPhone: "+91 98104 55678",
      deliveryAddress: "Plot 21, Sector 45, Gurugram",
      itemsSummary: "80 Bags UltraTech Weather Plus Cement",
      inventoryItemId: 101,
      quantity: 80,
      totalAmount: 31600,
      paymentStatus: "cod",
      orderStatus: "dispatched",
      orderDate: "2026-12-09",
      deliveryDate: "2026-12-10",
      channel: "WhatsApp",
    },
    {
      id: 3002,
      orderNumber: "ORD-2026-202",
      shopId: 2,
      shopName: "Sector 18 Tiles, Paint & Sanitary Hub",
      customerName: "Anil Kumar (Home Renovation)",
      customerPhone: "+91 98990 12345",
      deliveryAddress: "Flat 402, Lotus Boulevard, Sector 100, Noida",
      itemsSummary: "12 Boxes Kajaria Vitrified Floor Tiles 2x2",
      inventoryItemId: 103,
      quantity: 12,
      totalAmount: 11040,
      paymentStatus: "paid",
      orderStatus: "packed",
      orderDate: "2026-12-10",
      deliveryDate: "2026-12-10",
      channel: "Phone Call",
    },
    {
      id: 3003,
      orderNumber: "ORD-2026-203",
      shopId: 1,
      shopName: "Malhotra Hardware & Cement Showroom",
      customerName: "Mahavir Hardware Sub-Dealer",
      customerPhone: "+91 97112 88900",
      deliveryAddress: "Sohna Road Market Shop 9",
      itemsSummary: "6 Buckets Asian Paints Apex Ultima 20L",
      inventoryItemId: 102,
      quantity: 6,
      totalAmount: 29100,
      paymentStatus: "unpaid",
      orderStatus: "new_order",
      orderDate: "2026-12-10",
      deliveryDate: "2026-12-11",
      channel: "Counter",
    },
  ],
  warehouses: [
    {
      id: 1,
      name: "Manesar Central Distribution Godown",
      code: "WH-MAN-01",
      type: "central_hub",
      location: "IMT Manesar Sector 8",
      city: "Gurugram",
      managerName: "Suresh Nair",
      contactPhone: "+91 98110 44556",
      capacitySqft: 25000,
    },
    {
      id: 2,
      name: "Noida Sector 63 Stockyard",
      code: "WH-NOI-02",
      type: "central_hub",
      location: "Sector 63 Industrial Area",
      city: "Noida",
      managerName: "Ramesh Kumar",
      contactPhone: "+91 98112 77889",
      capacitySqft: 14000,
    },
  ],
  inventory: [
    {
      id: 101,
      siteId: 1,
      siteName: "Manesar Central Distribution Godown",
      warehouseId: 1,
      warehouseName: "Manesar Central Distribution Godown",
      hsnCode: "2523",
      batchNo: "UT-2026-12",
      storageBay: "Rack A-1",
      name: "UltraTech Weather Plus Cement",
      category: "Cement",
      unit: "Bags",
      currentStock: 1450,
      minThreshold: 300,
      unitCost: 395,
      status: "healthy",
    },
    {
      id: 102,
      siteId: 1,
      siteName: "Manesar Central Distribution Godown",
      warehouseId: 1,
      warehouseName: "Manesar Central Distribution Godown",
      hsnCode: "3209",
      batchNo: "AP-8821",
      storageBay: "Shelf P-4",
      name: "Asian Paints Apex Ultima 20L",
      category: "Paints & Coatings",
      unit: "Buckets",
      currentStock: 85,
      minThreshold: 25,
      unitCost: 4850,
      status: "healthy",
    },
    {
      id: 103,
      siteId: 2,
      siteName: "Noida Sector 63 Stockyard",
      warehouseId: 2,
      warehouseName: "Noida Sector 63 Stockyard",
      hsnCode: "6907",
      batchNo: "KAJ-409",
      storageBay: "Zone T-2",
      name: "Kajaria Vitrified Floor Tiles 2x2",
      category: "Tiles & Flooring",
      unit: "Boxes",
      currentStock: 18,
      minThreshold: 40,
      unitCost: 920,
      status: "low_stock",
    },
  ],
  sales: [
    {
      id: 301,
      siteId: 1,
      siteName: "Malhotra Hardware & Cement Showroom",
      invoiceNumber: "INV-RET-2026-011",
      clientName: "Gupta Hardware & Traders (Wholesale)",
      amount: 420000,
      taxGst: 75600,
      totalAmount: 495600,
      paymentStatus: "paid",
      dueDate: "2026-12-02",
    },
    {
      id: 302,
      siteId: 2,
      siteName: "Sector 18 Tiles, Paint & Sanitary Hub",
      invoiceNumber: "INV-RET-2026-012",
      clientName: "NCR Interior Studio Pvt Ltd",
      amount: 285000,
      taxGst: 51300,
      totalAmount: 336300,
      paymentStatus: "partial",
      dueDate: "2026-12-10",
    },
    {
      id: 303,
      siteId: 1,
      siteName: "Malhotra Hardware & Cement Showroom",
      invoiceNumber: "INV-RET-2026-013",
      clientName: "Sharma Contractor (Udhar Khata)",
      amount: 45000,
      taxGst: 8100,
      totalAmount: 53100,
      paymentStatus: "unpaid",
      dueDate: "2026-12-14",
    },
  ],
  stockTransfers: [
    {
      id: 601,
      transferNo: "MTN-202612-021",
      fromLocation: "Manesar Central Distribution Godown",
      toLocation: "Malhotra Hardware & Cement Showroom",
      itemName: "UltraTech Weather Plus Cement",
      quantity: 150,
      unit: "Bags",
      transferDate: "2026-12-10",
      status: "in_transit",
      vehicleNo: "HR 55 AC 9102",
      challanNo: "DC-RET-901",
    },
    {
      id: 602,
      transferNo: "MTN-202612-018",
      fromLocation: "Manesar Central Distribution Godown",
      toLocation: "Sector 18 Tiles, Paint & Sanitary Hub",
      itemName: "Asian Paints Apex Ultima 20L",
      quantity: 20,
      unit: "Buckets",
      transferDate: "2026-12-08",
      status: "received",
      vehicleNo: "UP 16 BT 2011",
      challanNo: "DC-RET-884",
    },
  ],
  goodsReceiptNotes: [
    {
      id: 701,
      grnNo: "GRN-202612-054",
      poNumber: "PO-SUP-2026-501",
      vendorName: "UltraTech Cement Ltd (Factory Direct)",
      destination: "Manesar Central Distribution Godown",
      itemName: "UltraTech Weather Plus Cement",
      quantity: 2000,
      unit: "Bags",
      date: "2026-12-05",
      qcStatus: "passed",
      receivedBy: "Suresh Nair",
      invoiceNo: "UT-INV-7712",
    },
  ],
  materialIssues: [
    {
      id: 801,
      misNo: "MIS-202612-031",
      location: "Noida Sector 63 Stockyard",
      contractorOrGang: "NCR Interior Dispatch Crew",
      workPackage: "Counter Dispatch Batch #14",
      itemName: "Kajaria Vitrified Floor Tiles 2x2",
      quantity: 25,
      unit: "Boxes",
      date: "2026-12-09",
      issuedBy: "Ramesh Kumar",
    },
  ],
  approvalQueue: [
    {
      id: 3011,
      entityType: "inventory_log",
      siteId: 1,
      siteName: "Manesar Central Distribution Godown",
      submitterName: "Anil Sharma",
      submitterRole: "SUPERVISOR",
      rawAiInput: "Godown mein 100 boxes Kajaria Floor Tiles aaj receive hua",
      summary: "Restock 100 Boxes Kajaria Vitrified Floor Tiles 2x2",
      details: {
        item: "Kajaria Vitrified Floor Tiles 2x2",
        quantity: 100,
        unit: "Boxes",
        vendorName: "Kajaria Ceramics Depot",
      },
      aiConfidence: 0.97,
      status: "pending",
      timestamp: "12 mins ago",
    },
    {
      id: 3012,
      entityType: "sales",
      siteId: 1,
      siteName: "Malhotra Hardware & Cement Showroom",
      submitterName: "Suresh Nair",
      submitterRole: "MANAGER",
      rawAiInput: "Sold 40 bags UltraTech cement to Verma Traders on credit for 15800",
      summary: "Credit Sale: 40 Bags UltraTech Cement to Verma Traders (₹15,800)",
      details: {
        clientName: "Verma Traders",
        item: "UltraTech Weather Plus Cement",
        quantity: 40,
        totalAmount: 15800,
      },
      aiConfidence: 0.95,
      status: "pending",
      timestamp: "30 mins ago",
    },
  ],
  purchases: [
    {
      id: 401,
      siteId: 1,
      siteName: "Manesar Central Distribution Godown",
      poNumber: "PO-SUP-2026-501",
      vendorName: "UltraTech Cement Ltd (Factory Direct)",
      vendorGstin: "27AAACU0192D1Z4",
      itemsSummary: "2,000 Bags UltraTech Weather Plus Cement",
      totalAmount: 790000,
      paymentStatus: "paid",
      deliveryStatus: "delivered",
    },
    {
      id: 402,
      siteId: 2,
      siteName: "Noida Sector 63 Stockyard",
      poNumber: "PO-SUP-2026-502",
      vendorName: "Kajaria Ceramics Depot",
      vendorGstin: "07AAACK1122E1Z9",
      itemsSummary: "300 Boxes Vitrified Floor Tiles 2x2",
      totalAmount: 276000,
      paymentStatus: "pending",
      deliveryStatus: "in_transit",
    },
  ],
  vendors: [
    {
      id: 1,
      name: "UltraTech Cement Ltd",
      contactPerson: "Regional Trade Desk",
      category: "Cement Manufacturer",
      gstin: "27AAACU0192D1Z4",
      phone: "+91 22 6691 7800",
      email: "orders@ultratech.example.com",
      city: "Mumbai / Delhi Depot",
      rating: 4.9,
      totalOrdersInr: 576000,
    },
    {
      id: 2,
      name: "Asian Paints Wholesale",
      contactPerson: "Dealer Support",
      category: "Paints & Coatings",
      gstin: "27AAACA3622F1Z2",
      phone: "+91 11 4150 2200",
      email: "trade@asianpaints.example.com",
      city: "Gurugram",
      rating: 4.8,
      totalOrdersInr: 276000,
    },
  ],
  staff: [
    {
      id: 1,
      siteId: 1,
      siteName: "Malhotra Hardware & Cement Showroom",
      name: "Anil Sharma",
      roleType: "monthly_staff",
      trade: "Showroom & POS Manager",
      phone: "+91 98110 22334",
      monthlySalary: 42000,
      attendanceToday: "unmarked",
    },
    {
      id: 2,
      siteId: 1,
      siteName: "Manesar Central Distribution Godown",
      name: "Ramesh Kumar",
      roleType: "monthly_staff",
      trade: "Warehouse Dispatch Supervisor",
      phone: "+91 98112 77889",
      monthlySalary: 28000,
      attendanceToday: "unmarked",
    },
  ],
  users: [
    defaultOwnerAccount,
    {
      id: 3,
      name: "Suresh Nair",
      username: "manager@dammerz.in",
      password: "mgr123",
      role: "manager",
      assignedSite: "Manesar Central Distribution Godown",
      phone: "+91 98110 44556",
      status: "active",
      createdAt: "2026-03-01",
    },
    {
      id: 5,
      name: "Anil Sharma",
      username: "supervisor@dammerz.in",
      password: "sup123",
      role: "supervisor",
      assignedSite: "Malhotra Hardware & Cement Showroom",
      phone: "+91 98110 22334",
      status: "active",
      createdAt: "2026-04-02",
    },
  ],
  expenses: [
    {
      id: 9001,
      title: "Showroom & Godown Monthly Rent",
      category: "Shop / Godown Rent",
      amount: 32000,
      paymentMode: "BANK",
      date: "2026-12-01",
      branchName: "Malhotra Hardware & Cement Showroom",
    },
    {
      id: 9002,
      title: "Tempo Delivery Freight (Sohna Road)",
      category: "Transport / Freight",
      amount: 4500,
      paymentMode: "CASH",
      date: "2026-12-10",
      branchName: "Manesar Central Distribution Godown",
    },
    {
      id: 9003,
      title: "Electricity & Loading Labor Tea",
      category: "Electricity & Water",
      amount: 6200,
      paymentMode: "UPI",
      date: "2026-12-11",
      branchName: "Malhotra Hardware & Cement Showroom",
    },
  ],
  quotations: [
    {
      id: 9501,
      quoteNumber: "EST-2026-101",
      customerName: "Agarwal Construction & Villas",
      customerPhone: "+91 98180 33445",
      validUntil: "2026-12-20",
      itemsSummary: "200 Bags UltraTech Weather Plus Cement + 25 Boxes Kajaria Tiles",
      inventoryItemId: 101,
      quantity: 200,
      totalAmount: 102000,
      status: "sent",
      createdDate: "2026-12-10",
    },
  ],
  stockReturns: [],
  businessProfile: {
    ...defaultBusinessProfile,
    companyName: "Malhotra Building Mart & Distributors",
    accountType: "product_based",
    industryCategory: "Building Material & Hardware Retail/Wholesale",
    onboardingCompleted: true,
  },
};

const LEDGER_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LEDGER_MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

/** Extract a YYYY-MM-DD date from English/Hinglish text and return cleaned text without the date phrase. */
export function extractDateFromText(
  rawText: string,
  fallbackIso: string
): { date: string; cleanedText: string } {
  const [fbY, fbM, fbD] = (fallbackIso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    ? fallbackIso.split("-").map(Number)
    : [2026, 12, 24]);

  const toIso = (y: number, m: number, d: number): string | null => {
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  };

  let text = rawText;

  // 1. ISO date: YYYY-MM-DD
  const isoMatch = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const valid = toIso(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    if (valid) {
      return { date: valid, cleanedText: text.replace(isoMatch[0], " ").trim() };
    }
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
  const dmyMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
  if (dmyMatch) {
    const rawY = Number(dmyMatch[3]);
    const y = rawY < 100 ? 2000 + rawY : rawY;
    const valid = toIso(y, Number(dmyMatch[2]), Number(dmyMatch[1]));
    if (valid) {
      return { date: valid, cleanedText: text.replace(dmyMatch[0], " ").trim() };
    }
  }

  // 3. "20 Dec [2026]" or "20th December" (only match 2020-2039 as a year so "15 Dec 2000 kharch" doesn't eat ₹2000!)
  const dmMonMatch = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s+(20[23]\d)(?!\s*(?:rs\.?|rupees?|inr|\/-|kharch|kharchi|salary|adv|advance|ot|overtime)\b))?\b/i
  );
  if (dmMonMatch) {
    const mo = LEDGER_MONTH_MAP[dmMonMatch[2].toLowerCase()];
    const y = dmMonMatch[3] ? Number(dmMonMatch[3]) : fbY;
    const valid = toIso(y, mo, Number(dmMonMatch[1]));
    if (valid) {
      return { date: valid, cleanedText: text.replace(dmMonMatch[0], " ").trim() };
    }
  }

  // 4. "Dec 20[, 2026]" (only match 2020-2039 as a year so "Dec 20 2000 kharch" doesn't eat ₹2000!)
  const monDmMatch = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20[23]\d)(?!\s*(?:rs\.?|rupees?|inr|\/-|kharch|kharchi|salary|adv|advance|ot|overtime)\b))?\b/i
  );
  if (monDmMatch) {
    const mo = LEDGER_MONTH_MAP[monDmMatch[1].toLowerCase()];
    const y = monDmMatch[3] ? Number(monDmMatch[3]) : fbY;
    const valid = toIso(y, mo, Number(monDmMatch[2]));
    if (valid) {
      return { date: valid, cleanedText: text.replace(monDmMatch[0], " ").trim() };
    }
  }

  // 5. "15 tareek / tarikh / tareekh / date"
  const tareekMatch = text.match(/\b(\d{1,2})\s*(?:tareekh?|tarikh|tareek|date)\b/i);
  if (tareekMatch) {
    const valid = toIso(fbY, fbM, Number(tareekMatch[1]));
    if (valid) {
      return { date: valid, cleanedText: text.replace(tareekMatch[0], " ").trim() };
    }
  }

  // 6. Relative: yesterday / kal, today / aaj
  if (/\b(yesterday|kal)\b/i.test(text)) {
    const ydt = new Date(Date.UTC(fbY, fbM - 1, fbD - 1));
    return {
      date: ydt.toISOString().split("T")[0],
      cleanedText: text.replace(/\b(yesterday|kal)\b/gi, " ").trim(),
    };
  }
  if (/\b(today|aaj)\b/i.test(text)) {
    return {
      date: fallbackIso,
      cleanedText: text.replace(/\b(today|aaj)\b/gi, " ").trim(),
    };
  }

  return { date: fallbackIso, cleanedText: text };
}

/** Format YYYY-MM-DD safely in UTC as "24 Dec 2026". */
export function formatLedgerDate(isoDate?: string): string {
  if (!isoDate) return "—";
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  const yr = m[1];
  const mo = Number(m[2]) - 1;
  const dy = Number(m[3]);
  return `${String(dy).padStart(2, "0")} ${LEDGER_MONTHS[mo] || m[2]} ${yr}`;
}

/**
 * Extract a Theka reference number from English or Hinglish text:
 * e.g. "3 no theka", "theka no. 3", "THK-003", "theka #2", "2nd theka", "teesra theka".
 */
export function extractThekaNoFromText(text: string): {
  thekaNo: string | null;
  thekaNum: number | null;
  cleanedText: string;
} {
  if (!text) return { thekaNo: null, thekaNum: null, cleanedText: "" };

  const wordMap: Array<[RegExp, number]> = [
    [/\b(?:pehla|pehle|first)\s+theka\b/i, 1],
    [/\b(?:doosra|dusra|second)\s+theka\b/i, 2],
    [/\b(?:teesra|tisra|third)\s+theka\b/i, 3],
    [/\b(?:chautha|fourth)\s+theka\b/i, 4],
    [/\b(?:panchwa|paanchwa|fifth)\s+theka\b/i, 5],
  ];
  for (const [re, num] of wordMap) {
    const m = text.match(re);
    if (m) {
      return {
        thekaNo: `THK-${String(num).padStart(3, "0")}`,
        thekaNum: num,
        cleanedText: text.replace(m[0], " ").replace(/\s+/g, " ").trim(),
      };
    }
  }

  const patterns: RegExp[] = [
    /\bthk[\s#-]*0*(\d{1,4})\b/i,
    /\btheka\s*(?:no\.?|number|num|#)\s*0*(\d{1,4})\b/i,
    /\b0*(\d{1,4})\s*(?:no\.?|number|num)\s*(?:waala|wala|wali|ka|ke|ki)?\s*theka\b/i,
    /\b0*(\d{1,3})(?:st|nd|rd|th)\s+theka\b/i,
    /\btheka\s+0*(\d{1,2})\b(?!\s*(?:rs\.?|rupees?|rupaye|rupaya|rupay|inr|\/-|k\b|hazar|hazaar))/i,
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 9999) {
        return {
          thekaNo: `THK-${String(n).padStart(3, "0")}`,
          thekaNum: n,
          cleanedText: text.replace(m[0], " ").replace(/\s+/g, " ").trim(),
        };
      }
    }
  }

  return { thekaNo: null, thekaNum: null, cleanedText: text };
}

export interface StaffPaymentLedgerEntry {
  id: number;
  date: string;
  formattedDate: string;
  type: "salary" | "kharch" | "overtime";
  amount: number;
  paymentMode: "CASH" | "UPI" | "BANK";
  note?: string;
  thekaId?: number;
  thekaNo?: string;
  thekaDescription?: string;
  effectSign: "+" | "-";
  runningLeftAfter: number;
}

/** Generate the next sequential Theka number (THK-001, THK-002, ...) for a staff member. */
export function getNextThekaNo(staff: MockState["staff"][0]): string {
  const entries = staff.thekaEntries || [];
  let maxNum = 0;
  for (const e of entries) {
    const m = String(e.thekaNo || "").match(/(\d+)\s*$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]) || 0);
  }
  const baseCount = entries.length + ((staff.thekaAmount || 0) > 0 ? 1 : 0);
  const nextNum = Math.max(maxNum, baseCount) + 1;
  return `THK-${String(nextNum).padStart(3, "0")}`;
}

/** Build a date-sorted ledger showing what was minused/added on each date and what balance is left. */
export function buildStaffPaymentLedger(
  staff: MockState["staff"][0],
  summary: { baseEarned: number; overtimePay: number; pfDeduction: number; advancePaid: number }
): {
  grossEarned: number;
  totalMinus: number;
  rawLeft: number;
  entries: StaffPaymentLedgerEntry[];
} {
  const grossEarned = summary.baseEarned + summary.overtimePay;
  const salaryPaid = staff.salaryPaid || 0;
  const totalMinus = summary.pfDeduction + summary.advancePaid + salaryPaid;
  const rawLeft = grossEarned - totalMinus;

  const thekaLookup = new Map<number, { thekaNo: string; description: string }>();
  const thekaTrackerForLabels = buildStaffThekaTracker(staff);
  for (const job of thekaTrackerForLabels.jobs) {
    thekaLookup.set(job.id, { thekaNo: job.thekaNo, description: job.description });
  }

  const rawEntries = [...(staff.salaryPayments || [])];
  const loggedOt = rawEntries.filter((e) => e.type === "overtime").reduce((a, e) => a + e.amount, 0);
  const loggedKharch = rawEntries.filter((e) => e.type === "kharch").reduce((a, e) => a + e.amount, 0);
  const loggedSalary = rawEntries.filter((e) => e.type === "salary").reduce((a, e) => a + e.amount, 0);

  // Opening balance before dated entries accounts for earned wages, PF, and any unlogged legacy totals
  let running =
    summary.baseEarned -
    summary.pfDeduction +
    (summary.overtimePay - loggedOt) -
    (summary.advancePaid - loggedKharch) -
    (salaryPaid - loggedSalary);

  const chronological = [...rawEntries].sort((a, b) => {
    const dc = (a.date || "").localeCompare(b.date || "");
    return dc !== 0 ? dc : a.id - b.id;
  });

  const computed: StaffPaymentLedgerEntry[] = chronological.map((e) => {
    const delta = e.type === "overtime" ? e.amount : -e.amount;
    running += delta;
    const tMeta = e.thekaId ? thekaLookup.get(e.thekaId) : undefined;
    return {
      id: e.id,
      date: e.date,
      formattedDate: formatLedgerDate(e.date),
      type: e.type,
      amount: e.amount,
      paymentMode: e.paymentMode || "CASH",
      note: e.note,
      ...(e.thekaId ? { thekaId: e.thekaId } : {}),
      ...(tMeta ? { thekaNo: tMeta.thekaNo, thekaDescription: tMeta.description } : {}),
      effectSign: e.type === "overtime" ? "+" : "-",
      runningLeftAfter: running,
    };
  });

  return {
    grossEarned,
    totalMinus,
    rawLeft,
    entries: computed.reverse(),
  };
}

export interface StaffThekaJobSummary {
  id: number;
  thekaNo: string;
  date: string;
  formattedDate: string;
  description: string;
  amount: number;
  status: "active" | "completed";
  isLegacy?: boolean;
  paidForTheka: number;
  kharchForTheka: number;
  otForTheka: number;
  totalMinus: number;
  leftAmount: number;
  payments: Array<{
    id: number;
    date: string;
    formattedDate: string;
    type: "salary" | "kharch" | "overtime";
    amount: number;
    paymentMode: "CASH" | "UPI" | "BANK";
    note?: string;
    runningLeftAfter: number;
  }>;
}

/** Build a date-sorted list of all Theka jobs for a worker with Theka No & per-Theka payment tracking. */
export function buildStaffThekaTracker(staff: MockState["staff"][0]): {
  jobs: StaffThekaJobSummary[];
  activeCount: number;
  completedCount: number;
  totalThekaAmount: number;
  totalLinkedMinus: number;
  unlinkedPaymentsCount: number;
} {
  const rawJobs: Array<{
    id: number;
    thekaNo?: string;
    date: string;
    description: string;
    amount: number;
    status: "active" | "completed";
    isLegacy?: boolean;
  }> = [...(staff.thekaEntries || [])].map((e) => ({
    id: e.id,
    thekaNo: e.thekaNo,
    date: e.date || "",
    description: e.description || "Theka Work",
    amount: e.amount || 0,
    status: e.status === "completed" ? "completed" : "active",
  }));

  if ((staff.thekaAmount || 0) > 0) {
    rawJobs.push({
      id: -Math.abs(staff.id || 1),
      date: staff.joiningDate || "",
      description: staff.thekaTitle || "Initial Theka / Contract Work",
      amount: staff.thekaAmount || 0,
      status: "active",
      isLegacy: true,
    });
  }

  // Assign deterministic sequential THK-001, THK-002... oldest-first for entries missing a saved thekaNo
  const chronoJobs = [...rawJobs].sort((a, b) => {
    const dc = (a.date || "").localeCompare(b.date || "");
    return dc !== 0 ? dc : a.id - b.id;
  });
  let seq = 1;
  const usedNos = new Set(chronoJobs.map((j) => j.thekaNo).filter(Boolean) as string[]);
  const numberedMap = new Map<number, string>();
  for (const j of chronoJobs) {
    if (j.thekaNo) {
      numberedMap.set(j.id, j.thekaNo);
    } else {
      let candidate = `THK-${String(seq).padStart(3, "0")}`;
      while (usedNos.has(candidate)) {
        seq += 1;
        candidate = `THK-${String(seq).padStart(3, "0")}`;
      }
      usedNos.add(candidate);
      numberedMap.set(j.id, candidate);
      seq += 1;
    }
  }

  rawJobs.sort((a, b) => {
    const dc = (b.date || "").localeCompare(a.date || "");
    return dc !== 0 ? dc : b.id - a.id;
  });

  const jobIds = new Set(rawJobs.map((j) => j.id));
  const allPayments = staff.salaryPayments || [];
  let totalThekaAmount = 0;
  let totalLinkedMinus = 0;
  let activeCount = 0;
  let completedCount = 0;

  const jobs: StaffThekaJobSummary[] = rawJobs.map((job) => {
    const linkedChrono = allPayments
      .filter((p) => p.thekaId === job.id)
      .sort((a, b) => {
        const dc = (a.date || "").localeCompare(b.date || "");
        return dc !== 0 ? dc : a.id - b.id;
      });
    let jobRunning = job.amount;
    const paymentsWithLeft = linkedChrono
      .map((p) => {
        jobRunning += p.type === "overtime" ? p.amount : -p.amount;
        return {
          id: p.id,
          date: p.date,
          formattedDate: formatLedgerDate(p.date),
          type: p.type,
          amount: p.amount,
          paymentMode: p.paymentMode || "CASH",
          note: p.note,
          runningLeftAfter: jobRunning,
        };
      })
      .reverse();

    const paidForTheka = linkedChrono.filter((p) => p.type === "salary").reduce((a, p) => a + p.amount, 0);
    const kharchForTheka = linkedChrono.filter((p) => p.type === "kharch").reduce((a, p) => a + p.amount, 0);
    const otForTheka = linkedChrono.filter((p) => p.type === "overtime").reduce((a, p) => a + p.amount, 0);
    const totalMinus = paidForTheka + kharchForTheka;
    const leftAmount = job.amount + otForTheka - totalMinus;

    totalThekaAmount += job.amount;
    totalLinkedMinus += totalMinus;
    if (job.status === "completed") completedCount += 1;
    else activeCount += 1;

    return {
      ...job,
      thekaNo: numberedMap.get(job.id) || "THK-001",
      formattedDate: formatLedgerDate(job.date),
      paidForTheka,
      kharchForTheka,
      otForTheka,
      totalMinus,
      leftAmount,
      payments: paymentsWithLeft,
    };
  });

  const unlinkedPaymentsCount = allPayments.filter((p) => !p.thekaId || !jobIds.has(p.thekaId)).length;

  return {
    jobs,
    activeCount,
    completedCount,
    totalThekaAmount,
    totalLinkedMinus,
    unlinkedPaymentsCount,
  };
}

/** Computes stock health tier consistently across inventory creation, restocking, and deductions. */
export function computeStockStatus(
  stock: number,
  threshold: number
): "healthy" | "low_stock" | "critical" {
  if (stock <= 0) return "critical";
  if (stock <= threshold) return "low_stock";
  return "healthy";
}
