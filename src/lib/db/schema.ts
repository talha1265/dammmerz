import { pgTable, text, serial, timestamp, integer, numeric, jsonb } from "drizzle-orm/pg-core";

// 1. Users & RBAC
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  role: text("role", {
    enum: ["owner", "project_manager", "site_manager", "engineer", "supervisor"],
  }).notNull().default("supervisor"),
  assignedSiteId: integer("assigned_site_id"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 2. Subscriptions (PayU payments for ₹2999, ₹6999, ₹9999)
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  planTier: text("plan_tier", {
    enum: ["tier1_2999", "tier2_6999", "tier3_9999"],
  }).notNull(),
  planName: text("plan_name").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  payuTxnId: text("payu_txn_id"),
  payuPaymentId: text("payu_payment_id"),
  status: text("status").notNull().default("active"),
  features: jsonb("features"),
  startDate: timestamp("start_date").defaultNow().notNull(),
  endDate: timestamp("end_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 3. Projects & Construction / Commercial Sites
export const sites = pgTable("sites", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  clientName: text("client_name").notNull(),
  location: text("location").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  budget: numeric("budget", { precision: 14, scale: 2 }).notNull(),
  spent: numeric("spent", { precision: 14, scale: 2 }).notNull().default("0"),
  status: text("status", {
    enum: ["planning", "in_progress", "on_hold", "completed"],
  }).notNull().default("in_progress"),
  startDate: timestamp("start_date"),
  targetCompletionDate: timestamp("target_completion_date"),
  managerId: integer("manager_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 4. Inventory Items (Tracked per Site/Project)
export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(), // Cement, TMT Steel, Sand, Bricks, Electrical, Plumbing, Tools
  unit: text("unit").notNull(), // bags, tons, brass, sqft, pieces, meters
  currentStock: numeric("current_stock", { precision: 12, scale: 2 }).notNull().default("0"),
  minThresholdAlert: numeric("min_threshold_alert", { precision: 12, scale: 2 }).notNull().default("10"),
  unitCost: numeric("unit_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

// 5. Inventory Logs (Inward/Outward/Transfers)
export const inventoryLogs = pgTable("inventory_logs", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  itemId: integer("item_id").notNull(),
  type: text("type", { enum: ["inward", "outward", "damaged", "transfer"] }).notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  partyName: text("party_name"), // Vendor or subcontractor
  challanOrBillNo: text("challan_bill_no"),
  remarks: text("remarks"),
  loggedByUserId: integer("logged_by_user_id").notNull(),
  approvalStatus: text("approval_status", {
    enum: ["pending", "approved", "rejected"],
  }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 6. Staff & Workers (Daily wage + Monthly salaried)
export const staffWorkers = pgTable("staff_workers", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id"),
  name: text("name").notNull(),
  roleType: text("role_type", {
    enum: ["monthly_staff", "daily_labor", "contractor_team"],
  }).notNull(),
  trade: text("trade").notNull(), // Mason, Carpenter, Electrician, Helper, Site Engineer, Supervisor
  phone: text("phone"),
  dailyWage: numeric("daily_wage", { precision: 10, scale: 2 }).default("0"),
  monthlySalary: numeric("monthly_salary", { precision: 10, scale: 2 }).default("0"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 7. Attendance Records
export const attendanceRecords = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  workerId: integer("worker_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  status: text("status", { enum: ["present", "absent", "half_day", "overtime"] }).notNull(),
  hoursWorked: numeric("hours_worked", { precision: 4, scale: 1 }).default("8.0"),
  loggedByUserId: integer("logged_by_user_id").notNull(),
  approvalStatus: text("approval_status", {
    enum: ["pending", "approved", "rejected"],
  }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 8. Sales Records (Invoices & Client Billing)
export const salesRecords = pgTable("sales_records", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  clientName: text("client_name").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  taxGst: numeric("tax_gst", { precision: 12, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  paymentStatus: text("payment_status", {
    enum: ["paid", "partial", "unpaid"],
  }).notNull().default("unpaid"),
  paymentDate: timestamp("payment_date"),
  dueDate: timestamp("due_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 9. Purchases & Bills (Materials, Rentals & Services)
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  poNumber: text("po_number").notNull().unique(),
  vendorName: text("vendor_name").notNull(),
  vendorGstin: text("vendor_gstin"),
  itemsSummary: text("items_summary").notNull(),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  paymentStatus: text("payment_status", {
    enum: ["paid", "pending", "advance_paid"],
  }).notNull().default("pending"),
  deliveryStatus: text("delivery_status", {
    enum: ["ordered", "in_transit", "delivered", "partial"],
  }).notNull().default("ordered"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 10. Vendors Directory
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  phone: text("phone").notNull(),
  email: text("email"),
  gstin: text("gstin"),
  category: text("category").notNull(), // Cement, Aggregates, Steel, ReadyMix, Heavy Machinery, Scaffolding
  address: text("address"),
  city: text("city"),
  state: text("state"),
  rating: numeric("rating", { precision: 3, scale: 1 }).default("4.5"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 11. Tenders & Bids
export const tenders = pgTable("tenders", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  tenderNumber: text("tender_number").notNull().unique(),
  authority: text("authority").notNull(), // CPWD, PWD, NHAI, Private Developer
  estimatedValue: numeric("estimated_value", { precision: 14, scale: 2 }).notNull(),
  emdAmount: numeric("emd_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  submissionDeadline: timestamp("submission_deadline").notNull(),
  status: text("status", {
    enum: ["draft", "submitted", "technical_eval", "financial_eval", "awarded", "rejected"],
  }).notNull().default("draft"),
  documentUrl: text("document_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 12. Daily Progress Reports (DPR)
export const dailyProgressReports = pgTable("daily_progress_reports", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull(),
  reportDate: text("report_date").notNull(), // YYYY-MM-DD
  weather: text("weather").default("Clear / Sunny"),
  laborCount: integer("labor_count").notNull().default(0),
  machineryActive: text("machinery_active"), // JCB, Concrete Mixer, Crane
  workCompleted: text("work_completed").notNull(),
  blockersOrDelays: text("blockers_or_delays"),
  safetyNotes: text("safety_notes"),
  loggedByUserId: integer("logged_by_user_id").notNull(),
  approvalStatus: text("approval_status", {
    enum: ["pending", "approved", "rejected"],
  }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 13. AI Staged Human-in-the-Loop Approval Queue
// Site managers / engineers input logs via conversational AI chatbot or WhatsApp.
// Gemini extracts JSON. They are queued here. The Owner approves before writing to production tables.
export const approvalQueue = pgTable("approval_queue", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type", {
    enum: ["inventory_log", "attendance", "daily_progress", "purchase_order", "site_expense"],
  }).notNull(),
  siteId: integer("site_id").notNull(),
  submittedByUserId: integer("submitted_by_user_id").notNull(),
  submitterName: text("submitter_name").notNull(),
  rawAiInput: text("raw_ai_input").notNull(),
  parsedPayload: jsonb("parsed_payload").notNull(),
  status: text("status", {
    enum: ["pending", "approved", "rejected"],
  }).notNull().default("pending"),
  aiConfidenceScore: numeric("ai_confidence_score", { precision: 4, scale: 2 }).default("0.95"),
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 14. Marketing Research Leads (Google Search + IndiaMART integration)
export const marketingResearchLeads = pgTable("marketing_research_leads", {
  id: serial("id").primaryKey(),
  source: text("source", {
    enum: ["google_research", "indiamart", "manual_entry"],
  }).notNull(),
  companyName: text("company_name").notNull(),
  contactPerson: text("contact_person"),
  phone: text("phone").notNull(),
  email: text("email"),
  city: text("city").notNull(),
  state: text("state"),
  requirement: text("requirement").notNull(),
  estimatedLeadBudget: numeric("estimated_lead_budget", { precision: 12, scale: 2 }),
  leadScore: integer("lead_score").default(75), // 1-100
  status: text("status", {
    enum: ["new", "calling_queued", "call_completed", "interested", "converted", "closed"],
  }).notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 15. AI Calling Agent Campaigns
export const aiCallCampaigns = pgTable("ai_call_campaigns", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id"),
  leadName: text("lead_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  callStatus: text("call_status", {
    enum: ["scheduled", "in_progress", "completed", "busy_no_answer", "failed"],
  }).notNull().default("scheduled"),
  callDurationSeconds: integer("call_duration_seconds").default(0),
  callPitchUsed: text("call_pitch_used"),
  callTranscript: text("call_transcript"),
  leadSentiment: text("lead_sentiment", {
    enum: ["highly_interested", "warm", "neutral", "not_interested"],
  }),
  aiSummary: text("ai_summary"),
  nextAction: text("next_action"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 16. AI Meta Ads Campaigns (Instagram / Facebook Ad Generation & Management)
export const metaAdCampaigns = pgTable("meta_ad_campaigns", {
  id: serial("id").primaryKey(),
  campaignName: text("campaign_name").notNull(),
  prompt: text("prompt").notNull(),
  videoUrl: text("video_url"),
  targetAudience: jsonb("target_audience"), // cities, demographics, interests (Real Estate, Builders, Architects)
  generatedHeadlines: jsonb("generated_headlines"), // Array of AI headlines
  generatedPrimaryText: text("generated_primary_text"),
  callToAction: text("call_to_action").default("LEARN_MORE"),
  dailyBudgetInr: numeric("daily_budget_inr", { precision: 10, scale: 2 }).default("1500.00"),
  status: text("status", {
    enum: ["draft", "ready_for_review", "published", "paused"],
  }).notNull().default("draft"),
  metaAdId: text("meta_ad_id"),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  leadsGenerated: integer("leads_generated").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
