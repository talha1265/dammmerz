export interface SubscriptionTier {
  id: string;
  name: string;
  tierKey: "tier1_2999" | "tier2_6999" | "tier3_9999";
  priceInr: number;
  period: string;
  description: string;
  badge?: string;
  features: string[];
}

export interface PlanBillingBreakdown {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  formattedAmount: string;
}

function parsePlanPrice(raw: string | undefined, fallback: number): number {
  const num = Number((raw || "").trim());
  return Number.isFinite(num) && num > 0 ? Math.round(num) : fallback;
}

export function getPlanPrices(): {
  tier1: number;
  tier2: number;
  tier3: number;
} {
  return {
    tier1: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER1_PRICE ?? process.env.PLAN_TIER1_PRICE,
      2999
    ),
    tier2: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER2_PRICE ?? process.env.PLAN_TIER2_PRICE,
      6999
    ),
    tier3: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER3_PRICE ?? process.env.PLAN_TIER3_PRICE,
      9999
    ),
  };
}

export function calculatePlanBilling(basePriceInr: number): PlanBillingBreakdown {
  const baseAmount = Math.max(1, Math.round(Number(basePriceInr) || 0));
  const gstAmount = Math.round(baseAmount * 0.18);
  const totalAmount = baseAmount + gstAmount;
  return {
    baseAmount,
    gstAmount,
    totalAmount,
    formattedAmount: totalAmount.toFixed(2),
  };
}

export function getSubscriptionPlans(): SubscriptionTier[] {
  const { tier1, tier2, tier3 } = getPlanPrices();
  return [
    {
      id: "plan_tier1",
      tierKey: "tier1_2999",
      name: "AI Core & Research",
      priceInr: tier1,
      period: "/month",
      description: "Ideal for small shops, local contractors & site owners starting with AI automation.",
      features: [
        "Site / Shop Sales, Customer Orders & Purchases tracker",
        "Easy Stock Register & Warehouse inventory management",
        "Staff & daily wage worker Hajri / Payroll",
        "AI Chatbot for staff with Owner confirmation",
        "WhatsApp alerts & Owner console",
        "AI Market Research Agent (Google Search powered)",
        "Standard PDF Daily Progress & Billing Reports",
      ],
    },
    {
      id: "plan_tier2",
      tierKey: "tier2_6999",
      name: "Growth + IndiaMART & AI Caller",
      priceInr: tier2,
      period: "/month",
      description: "For expanding businesses wanting automated inbound/outbound lead flow & multi-godown control.",
      badge: "Most Popular",
      features: [
        `Everything in AI Core (₹${tier1.toLocaleString("en-IN")})`,
        "Direct IndiaMART Buyer Lead Integration",
        "Autonomous AI Calling Agent with voice pitches",
        "Two-way WhatsApp data sync & live voice updates",
        "Multi-warehouse inward/outward MTN transfers & GRN QC",
        "Vendor quotation & tender bidding portal",
        "Subcontractor bill & advance deduction calculator",
        "Priority WhatsApp & phone support",
      ],
    },
    {
      id: "plan_tier3",
      tierKey: "tier3_9999",
      name: "Enterprise + AI Meta Ads Manager",
      priceInr: tier3,
      period: "/month",
      description: "Complete enterprise powerhouse with autonomous Instagram & Meta Ads engine.",
      badge: "Full Automation",
      features: [
        `Everything in Growth (₹${tier2.toLocaleString("en-IN")})`,
        "Autonomous AI Meta Ads Manager (Instagram/FB)",
        "Upload video + prompt → AI generates copy & launches ad",
        "High-intent buyer & developer audience targeting",
        "Unlimited Shop, Warehouse & Site team logins",
        "Automated WhatsApp Voice & Text approval flows",
        "Automated Profit & Loss, GST reconciliation",
        "Dedicated account manager & 99.9% SLA",
      ],
    },
  ];
}

export function findPlanByTierKey(tierKey?: string | null): SubscriptionTier | undefined {
  if (!tierKey) return undefined;
  return getSubscriptionPlans().find((p) => p.tierKey === tierKey);
}

export const SUBSCRIPTION_PLANS: SubscriptionTier[] = getSubscriptionPlans();
