export type UserRole = "owner" | "project_manager" | "manager" | "site_engineer" | "supervisor";

export type BusinessAccountType = "service_based" | "product_based";
export type BusinessSize = "small_local" | "mid_enterprise";

export interface BusinessProfile {
  companyName: string;
  ownerName: string;
  gstin: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  accountType: BusinessAccountType;
  businessSize?: BusinessSize;
  industryCategory: string;
  subscriptionTier: string;
  onboardingCompleted: boolean;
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
    dailyWage?: number;
    monthlySalary?: number;
    attendanceToday: "present" | "absent" | "half_day";
    attendanceLog?: Record<string, "present" | "half_day" | "absent">;
  }>;
  sales: Array<{
    id: number;
    siteId: number;
    siteName: string;
    invoiceNumber: string;
    clientName: string;
    amount: number;
    taxGst: number;
    totalAmount: number;
    paymentStatus: "paid" | "partial" | "unpaid";
    dueDate: string;
  }>;
  purchases: Array<{
    id: number;
    siteId: number;
    siteName: string;
    poNumber: string;
    vendorName: string;
    vendorGstin: string;
    itemsSummary: string;
    totalAmount: number;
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
    entityType: "inventory_log" | "attendance" | "daily_progress" | "purchase_order" | "sales" | "site_expense";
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
    customerPhone: string;
    itemsSummary: string;
    paymentMode: "UPI" | "CASH" | "CARD" | "CREDIT";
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
    customerPhone: string;
    deliveryAddress: string;
    itemsSummary: string;
    inventoryItemId?: number;
    quantity?: number;
    totalAmount: number;
    paymentStatus: "paid" | "unpaid" | "cod";
    orderStatus: "new_order" | "packed" | "dispatched" | "delivered" | "cancelled";
    orderDate: string;
    deliveryDate?: string;
    channel: "Walk-In" | "WhatsApp" | "Phone Call" | "Counter";
    convertedToInvoice?: string;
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
      attendanceToday: "present",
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
      attendanceToday: "present",
    },
  ],
  sales: [
    {
      id: 301,
      siteId: 1,
      siteName: "CyberCity Commercial Tower B",
      invoiceNumber: "INV-202611-001",
      clientName: "DLF Commercial Assets Ltd",
      amount: 4500000,
      taxGst: 810000,
      totalAmount: 5310000,
      paymentStatus: "paid",
      dueDate: "2026-12-15",
    },
    {
      id: 302,
      siteId: 2,
      siteName: "Apex Green Valley Luxury Towers",
      invoiceNumber: "INV-202611-002",
      clientName: "Apex Infratech Group",
      amount: 3200000,
      taxGst: 576000,
      totalAmount: 3776000,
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
  tenders: [],
  dailyReports: [],
  approvalQueue: [],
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
      code: "SHP-NOI-02",
      location: "Plot 14, Marble & Tile Market",
      city: "Noida",
      managerName: "Deepak Verma",
      phone: "+91 98115 99887",
      monthlyTurnoverInr: 2450000,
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
      attendanceToday: "present",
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
      attendanceToday: "present",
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
  businessProfile: {
    ...defaultBusinessProfile,
    companyName: "Malhotra Building Mart & Distributors",
    accountType: "product_based",
    industryCategory: "Building Material & Hardware Retail/Wholesale",
    onboardingCompleted: true,
  },
};
